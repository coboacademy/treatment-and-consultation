<?php

namespace Tests\Unit;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Process\Process;

class DefinitionOfDoneHookTest extends TestCase
{
    private const ROOT = __DIR__.'/../..';

    public static function prompts(): array
    {
        return [
            'open refactor' => ['Refactor code in patient info', true],
            'open style change' => ['change toast style', true],
            'open improvement' => ['improve ui at http://localhost:8000/profile', true],
            'open feature' => ['add a billing report page', true],
            'criteria only in a paste' => ['clean up this <pasted_content id="1">Done when: x</pasted_content id="1">', true],
            'done when' => ['Refactor patient info. Done when: no visual change', false],
            'goal' => ["clean up the forms folder. goal:\n- errors scroll into view", false],
            'delegated' => ['improve the profile page, you decide', false],
            'exact size' => ['improve the font size to 14 px', false],
            'concrete edit' => ['make male gender chip in patient info has color blue', false],
            'file name' => ['use mui button only, so later I just modify the theme.ts file', false],
            'question' => ['why did you refactor this?', false],
            'commit' => ['commit changes', false],
            'slash command' => ['/code-review improve the forms', false],
            'empty' => ['', false],
        ];
    }

    #[DataProvider('prompts')]
    public function test_open_ended_prompts_ask_for_a_definition_of_done(string $prompt, bool $asks): void
    {
        $process = $this->runHook(json_encode(['prompt' => $prompt]));

        $this->assertSame(0, $process->getExitCode(), $process->getErrorOutput());
        $this->assertSame($asks, str_contains($process->getOutput(), 'definition of done'));
    }

    public function test_unreadable_input_never_blocks_the_prompt(): void
    {
        $process = $this->runHook('not json');

        $this->assertSame(0, $process->getExitCode());
        $this->assertSame('', $process->getOutput());
    }

    public function test_hook_is_registered_and_its_rule_exists(): void
    {
        $settings = json_decode(file_get_contents(self::ROOT.'/.claude/settings.json'), true);

        $this->assertStringContainsString(
            '.claude/hooks/ask-definition-of-done.php',
            $settings['hooks']['UserPromptSubmit'][0]['hooks'][0]['command'],
        );
        $this->assertStringContainsString('**Define done**', file_get_contents(self::ROOT.'/AGENTS.md'));
    }

    private function runHook(string $input): Process
    {
        $process = new Process([PHP_BINARY, self::ROOT.'/.claude/hooks/ask-definition-of-done.php'], null, null, $input);
        $process->run();

        return $process;
    }
}
