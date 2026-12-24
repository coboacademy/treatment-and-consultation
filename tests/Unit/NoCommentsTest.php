<?php

namespace Tests\Unit;

use PhpToken;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Finder\Finder;

class NoCommentsTest extends TestCase
{
    private const ROOT = __DIR__.'/../..';

    private const LAST_EXEMPT_MIGRATION = '2026_12_23_999999';

    public function test_php_files_have_no_comments(): void
    {
        $files = Finder::create()->files()->name('*.php')->notName('*.blade.php')
            ->in(array_map(fn (string $folder) => self::ROOT."/{$folder}", ['app', 'database', 'routes', 'tests']))
            ->append([self::ROOT.'/bootstrap/app.php']);
        $found = [];

        foreach ($files as $file) {
            if (str_contains($file->getPathname(), '/migrations/') && $file->getFilename() < self::LAST_EXEMPT_MIGRATION) {
                continue;
            }

            foreach (self::commentLines(file_get_contents($file->getPathname())) as $line) {
                $found[] = substr($file->getPathname(), strlen(self::ROOT) + 1).":{$line}";
            }
        }

        $this->assertSame([], $found, 'Remove these comments; only PHPDoc types are allowed.');
    }

    public function test_css_and_blade_files_have_no_comments(): void
    {
        $files = Finder::create()->files()->name(['*.css', '*.blade.php'])->in(self::ROOT.'/resources');
        $found = [];

        foreach ($files as $file) {
            if (preg_match('~/\*|<!--|\{\{--~', $file->getContents())) {
                $found[] = $file->getRelativePathname();
            }
        }

        $this->assertSame([], $found, 'Remove the comments in these files.');
    }

    public static function snippets(): array
    {
        return [
            'line comment' => ['<?php // note', [1]],
            'hash comment' => ["<?php\n# note", [2]],
            'block comment' => ['<?php /* note */', [1]],
            'prose doc' => ["<?php\n/** Load the page. */", [2]],
            'prose before a type' => ["<?php\n/**\n * Load it.\n *\n * @return array<int>\n */", [2]],
            'type doc' => ["<?php\n/**\n * @return array{\n *     id: int,\n * }\n */", []],
            'inline type doc' => ['<?php /** @var int $id */', []],
            'attribute' => ['<?php #[Pure] function a() {}', []],
            'url in a string' => ['<?php $url = "https://example.com";', []],
        ];
    }

    #[DataProvider('snippets')]
    public function test_comments_are_told_apart_from_types(string $code, array $lines): void
    {
        $this->assertSame($lines, self::commentLines($code));
    }

    /**
     * @return list<int>
     */
    private static function commentLines(string $code): array
    {
        $lines = [];

        foreach (PhpToken::tokenize($code) as $token) {
            $isTypeDoc = $token->is(T_DOC_COMMENT) && preg_match('~^/\*\*[\s*]*@~', $token->text);

            if ($token->is([T_COMMENT, T_DOC_COMMENT]) && ! $isTypeDoc) {
                $lines[] = $token->line;
            }
        }

        return $lines;
    }
}
