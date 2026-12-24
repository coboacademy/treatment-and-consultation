<?php

namespace Tests\Unit;

use PHPUnit\Framework\TestCase;
use Symfony\Component\Finder\Finder;

class AgentDocsTest extends TestCase
{
    private const ROOT = __DIR__.'/../..';

    public function test_paths_named_in_agent_docs_exist(): void
    {
        $missing = [];

        foreach ($this->docs() as $name => $content) {
            preg_match_all('~(?<![\w/.-])(?:app|bootstrap|config|database|docs?|resources|routes|tests|\.agents|\.claude|\.githooks)/[\w./-]+~', $content, $matches);

            foreach (array_unique($matches[0]) as $path) {
                if (! file_exists(self::ROOT.'/'.rtrim($path, '.'))) {
                    $missing[] = "{$name}: {$path}";
                }
            }
        }

        $this->assertSame([], $missing, 'Update the docs: these paths no longer exist.');
    }

    public function test_every_skill_is_listed_in_the_agent_guide(): void
    {
        $guide = file_get_contents(self::ROOT.'/AGENTS.md');

        foreach (glob(self::ROOT.'/.agents/skills/*/SKILL.md') as $skill) {
            $this->assertStringContainsString('.agents/skills/'.basename(dirname($skill)).'/SKILL.md', $guide);
        }
    }

    public function test_code_examples_have_no_comments(): void
    {
        $found = [];

        foreach ($this->docs() as $name => $content) {
            preg_match_all('~```(?:php|tsx?)\n(.*?)```~s', $content, $blocks);

            foreach ($blocks[1] as $block) {
                if (preg_match('~(?<!:)//|/\*(?!\*\s*@)~', $block)) {
                    $found[] = $name;
                }
            }
        }

        $this->assertSame([], $found, 'Agents copy these examples, so they must follow the no-comments rule.');
    }

    /**
     * @return array<string, string>
     */
    private function docs(): array
    {
        $files = Finder::create()->files()->name('*.md')->ignoreDotFiles(false)
            ->in([self::ROOT.'/.agents', self::ROOT.'/docs'])
            ->append([self::ROOT.'/AGENTS.md']);
        $docs = [];

        foreach ($files as $file) {
            $docs[substr($file->getPathname(), strlen(self::ROOT) + 1)] = file_get_contents($file->getPathname());
        }

        return $docs;
    }
}
