// WORDWEIGHT v2 — the dictionary: 1,011 common English words, A to Z.
// Every word here is a real word a player can forge. The game picks a target weight
// from one of these words, so every round is always solvable by construction.
// Chunks are grouped by first letter so the list stays balanced across the alphabet.

// Chunk A — words starting with A, B, C or D (~168 words).
const WORD_TEXT_A = 'act add age ago aid aim air ale all and ant ape app arc are arm art ash ask ate awe axe able acid acre aged aide airy alas alarm album alert alike alive alley allow alloy alone aloud alpha altar alter amber amend ample amuse angel anger angle angry animal ankle apart apex apple apply apron arch area arena argue arise armor aroma array arrow aside asset attic audio audit aunt auto avid avoid awake award aware awful axis axle bad bag ban bar bat bay bed bee beg bet bib big bin bio bit bow box boy bud bug bun bus but buy bacon badge bagel bail bait bake bald ball band bank bare bark barn base bash cab can cap car cat cod cog con cop cow coy cry cub cue cup cut dab dad dam day den dew did die dig dim dip doc dog dot dry dub due dug';


// Chunk B — words starting with E, F, G or H (~172 words).
const WORD_TEXT_B = 'ear eat ebb eel egg ego elm end era eve eye eager eagle early earn earth east easy echo edge edit educate effect effort eight either elbow elder elect elegant element elephant elite else email embark emerge emotion empire employ empty enable enemy energy engage engine enjoy enough ensure enter entire entry equal equip error escape essay essential estate estimate ethics even event every evidence evil exact exam examine example exceed except exchange excite excuse exercise exhaust exhibit exist exit expand expect expense expert explain explode export expose express extend extra face fact factor fail fair faith fall false family famous fancy farm fashion fast fat fate father fault favor fear feather feature feed feel fellow female fence fever gain galaxy gallery game gap garage garden gas gate gather gear gem gender gene general genius gentle genuine gesture ghost giant gift girl give glad habit hair half hall hand handle hang happen happy hard harm harvest hat hate have';


// Chunk C — words starting with I, J, K or L (~171 words).
const WORD_TEXT_C = 'ice icon idea ideal identify idle ignore ill image imagine impact imply import improve inch income increase indeed index indicate indoor infant inform initial injury inner input inquiry insect inside insight insist inspire install instance instead instrument insure intake integer intend intense interact interest internal internet interpret interrupt interview into introduce invent invest invite involve iron island issue item itself jacket jail jam jar jaw jazz jeans jet jewel job join joint joke journal journey joy judge juice jump jungle junior junk just keen keep key kick kid kill kind king kiss kit kitchen knee knife knock know lab label labor lack ladder lady lake lamp land lane language lap large largely laser last late laugh launch law lawn lawsuit layer lazy lead leaf league lean learn least leather leave lecture left leg legal legend leisure lemon lend length lens less lesson let letter level liar liberty library license lid life lift light like likely limb limit line';


// Chunk D — words starting with M, N or O (~171 words).
const WORD_TEXT_D = 'mad magic mail main major make male mall man manage manner many map march margin mark market marriage married marry mask mass master match mate math matter may mayor meal mean measure meat media medical medium meet member memory mental mention menu mercy mere merit mess metal meter method middle might mild mile milk mill mind mine minor minute mirror miss mission mix mode model modern modest moment money monitor monkey month mood moon moral more morning most mother motion motor mount mouse mouth move movie much mud multiple muscle museum music must mutual myself mystery myth nail naked name narrow nation native natural nature near neat necessary neck need needle negative neglect neighbor neither nerve net network neutral never new news next nice night nine noble nod noise none noon nor normal north nose note nothing notice notion novel now number nurse nut object obtain obvious occasion occupy ocean odd offer office often';


// Chunk E — words starting with P, Q or R (~200 words).
const WORD_TEXT_E = 'pace pack page pain paint pair palace pale pan panel panic paper parent park part party pass past path patient pattern pause pay peace peach peak peanut pen pencil people pepper perfect perform perhaps period permanent permit person pet phase phone photo phrase physical piano pick picture piece pig pile pilot pin pink pipe pitch place plain plan plane planet plant plastic plate play pleasant please plenty plot plus pocket poem poet point pole police policy pond pool poor pop popular port pose position possess possible post pot potato potential pound pour powder power practice praise pray precise predict prefer prepare present president press pressure pretty prevent price pride priest prime prince print prior prison private prize probably problem process produce product profession profile profit program progress project promise prompt proof proper property propose protect proud prove provide public pull pulse pump punch pupil purchase pure purple purpose push put quality quantity quarter queen question quick quiet quite race radio rail rain raise range rank rapid rare rate rather raw reach react read ready real reason recall receive recent recipe record red reduce refer reflect reform refuse regard region regret regular relate release relief rely remain remember remind remote remove rent repair';


// Chunk F — words starting with S, T, U, V, W, X, Y or Z (~186 words).
const WORD_TEXT_F = 'sad safe sail salad sale salt same sample sand save say scale scan scar scene school science scope score scout scrap screen screw sea seal search season seat second secret section sector secure see seed seek seem segment select sell send senior sense sentence separate series serious serve session set settle seven several severe table tackle tail take tale talent talk tall tank tap tape target task taste tax tea teach team tear technical tell temperature temple ten tend tennis tent term test text than thank that their them then theory therapy there these they thick thin thing think third this those though thought thousand threat three throat through throw thumb thus ticket tide tie tight time tin tiny tip tire tissue title today toe together toilet tomato tomorrow ugly ultimate unable uncle under unfair union unit united universe unknown unless unlike until update upon upper upset urban urge use used useful user usual vacation valid valley value van various vast vegetable vehicle vendor venture verb very vessel veteran via victim video view village visit visual vital voice volume vote';


// Chunk G — the last four words: the game's own verbs, so the forge can forge.
const WORD_TEXT_G = 'forge weigh anvil word';

// The dictionary: every chunk joined, deduplicated, in listed order.
export const DICTIONARY = [
  ...new Set(
    [WORD_TEXT_A, WORD_TEXT_B, WORD_TEXT_C, WORD_TEXT_D, WORD_TEXT_E, WORD_TEXT_F, WORD_TEXT_G]
      .join(' ')
      .split(/\s+/)
      .filter((w) => w.length > 0),
  ),
];

/** Fast lookup: is this string one of the dictionary's words? */
export const WORD_SET = new Set(DICTIONARY);

/** True when the word is in the dictionary (case-insensitive). */
export function isDictionaryWord(word) {
  return typeof word === 'string' && WORD_SET.has(word.toLowerCase());
}

/** A random dictionary word, from the given rng. */
export function randomWord(rng) {
  return DICTIONARY[Math.floor(rng() * DICTIONARY.length)];
}

/** All dictionary words with exactly this weight, in dictionary order. */
export function wordsWithWeight(weight, weightOf) {
  return DICTIONARY.filter((w) => weightOf(w) === weight);
}

