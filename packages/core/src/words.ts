/**
 * Every word in a phrase must be on this list before it can appear on a card.
 * It's deliberately small and generic: names, companies and project words can't get through
 * because they're simply not here. Add words, never patterns.
 */
const LIST = `
a about actually add again ah all almost already also always am an and another any anything anyway are
as ask at awesome away back bad be beautiful because before being best better big bit break broke broken
bug bugs but button by can cant can't change check clean cleaner clear close code color colour come commit
complete continue cool copy could curious damn deeper delete design did didnt didn't different do does doesnt
doesn't doing done dont don't down draft each easier edit else empty end enough error errors even ever every
everything exactly example explain fail failed failing feel feels file final finally find fine finish first fix
fixed fixes for format from full function functions go good great guess hard has have help here hey hi hmm
how huh i i'm idea if im in instead is isnt isn't it it's its just keep kill know last later layout less let
let's lets like line lines little lol long look looks lot love make makes me mean meh minimal mobile more
most move much must my need never new next nice no nope not nothing now of off ok okay old on once one only
oops or other our out over page perfect please pls plz polish pop premium pretty problem proceed push quick
quickly read ready real really redo refactor remove rename revert review right rule run same save says
section see seems send ship short shorter should show simple simpler slow smaller so some something sorry
start still stop strategic style sure take tell test tests text than thank thanks that that's thats the
them then there these they thing things think this those thought thx time tldr to too try two ty ugh under
undo up update us use v2 version very wait want was way we weird well what what's whats when where which
why will with without work works world worse would wow write wrong yeah yep yes yet you your yours
into turn pass prd sound ai corporate
again? why? done. no. ok. yes. continue.
`

export const COMMON_WORDS: ReadonlySet<string> = new Set(
  LIST.split(/\s+/)
    .map((w) => w.replace(/[.?!]+$/, ''))
    .filter(Boolean),
)
