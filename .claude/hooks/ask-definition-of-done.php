<?php

$input = json_decode(stream_get_contents(STDIN), true);
$prompt = trim(preg_replace('~<pasted_content\b.*?</pasted_content[^>]*>~s', '', $input['prompt'] ?? ''));

$openEnded = '~\b(refactor|improve|enhance|optimi[sz]e|polish|moderni[sz]e|redesign|restyle|rework|simplify|clean(ing)?[ -]?up|make .{0,60}\b(better|nicer|cleaner|faster)|(change|modify|update) .{0,40}\b(style|design|theme(?!\.)|ui|ux|layout)|(build|create|implement|add) .{0,60}\b(module|feature|page|dashboard|report))\b~is';
$hasDefinitionOfDone = '~\b(done when|definition of done|dod|acceptance criteria|must (still|not|keep|pass)|no (visual|behaviou?r|functional) changes?|keep the same|same (behaviou?r|functionality)|(ui|style|backend) only|you decide|your call|\d+ ?px)\b|\b(goals?|expected( result)?):~i';
$isQuestionOrCommand = '~^(/|<|(why|what|does|do you|is|are|how|where|which|when|who|can you explain|explain|evaluate|review|commit|yes|no)\b)~i';

if (
    $prompt === ''
    || preg_match($isQuestionOrCommand, $prompt)
    || preg_match($hasDefinitionOfDone, $prompt)
    || ! preg_match($openEnded, $prompt)
) {
    exit(0);
}

echo 'This prompt looks open-ended and states no definition of done. Follow "Define done" in the AGENTS.md workflow: '
    .'unless this conversation already settles it, ask the user before changing any file.';
