# Authoring Play / Build / Understand projects

Start with a question a player can answer by trying something. Use the same decision again in code, then ask where the rule would need to change outside the game. Safe Cracker and Locksmith make a useful pair. Both give a correct answer priority on the final turn, although one counts down and the other counts up.

## Opt in

1. Set `presentation: house` on the module index. Its MDX body supplies the Play material. Preserve setup advice and links to earlier courses.
2. Add `experience` to the corresponding units YAML. See Safe Cracker for a short example. Use `language` for the actual dialect or CPU, `play` for the player question and `build` for the destination.
3. For a staged playable file set `stagedPlayer: true`. The last unit supplies the existing run strip, modal and downloads when media is staged. The final lesson remains reachable without media. For an editor, omit that flag and supply the appropriate component in MDX. See Locksmith and Meteor Storm.
4. Keep the existing phase ranges. Cover every published unit exactly once, in order. Add a `challenge` with an observable check to each phase. Lesson numbers resolve through the catalogue, including custom slugs.
5. List `ideas` as [unit number, concept, question] triples. Author `briefs` with title, task, check, hint and unit. Include an independent application outside games.

## Share an idea across languages

An optional `decision` adds a two-condition investigation and reciprocal links to the other decision examples. Supply a question, two inputs and four outcomes in order (neither, second only, first only, both). Supply a short code excerpt from the finished program, explain the rule and identify any simplifications. The interactive model selects authored outcomes. It does not execute the excerpt. The `transfer` question should change the context and ask the learner to decide what still holds.

For another experiment use `investigations` with an id, prompt and unit numbers. The id selects a component by filename under `src/investigations`. Put lesson-specific instructions and unit links in the catalogue. Render the slot where learners should test the model against the program. Give controls visible labels and scope state to one instance. An existing investigation needs no layout or registry change.

## Verify

Run the content and type checks. Run Playwright against the project experience and Meteor Storm specs with built media available. Check narrow screens, each input combination, a cross-language link, the source and the final lesson. The player opening is a separate check from completing a game or validating original hardware behaviour.

## What Learn lists

Learn needs no authoring of its own. It lists every module of kind `course` whose status is `complete`, and the first `teaching` module of each track, from the module catalogues. A new course appears when its catalogue entry is complete and `src/courses/index.ts` names it.

The page opens on one stage of a published course, with enough explanation beside it to answer the question cold. It records the same pass as the stage's own page. Choose a stage with that property if the opening changes. The stage's first question and the picture beside it describe the same scene, so change them together.

The homepage and Learn both answer “Never programmed before?” with the same first lesson. Change them together.

## Publish a game before writing lessons

Play lists the arcade collection independently of the curriculum. Add a single MDX file under `src/arcade/`. Its filename determines the stable address `/play/<slug>/`. Supply title, machine, image, invitation and controls. Put the runnable experience in the body. Use a game component that loads the release directly, or reuse an existing staged program with RunIt and RunPanel when that is the intended version.

A game's page shows its picture and one **Play** button. Source, downloads and file details fold away below. Ask the component for this with its `play` prop:

- `RunIt`: `play="Dash" capture="/images/…"`, followed by `<RunPanel />`. Play opens the game's panel and starts it. Where the machine needs ROM files, the player asks for them first.
- `BasicAndRun`: `play={{name: "Locksmith", image: "/images/…"}}`. Add any keys the game needs on a phone with `keys`.
- `MeteorExperiment`, or `AssembleAndRun` for another Spectrum assembly game: `play={true}`. The page's own `image` fills the screen until the game starts.

Write `controls` for someone who has just pressed Play. Name the keys, not the tools, and say so if the game needs a keyboard.

If the visitor has to supply anything, such as system ROM files, say what and how in `needs`. The card and the game's page then show it before anyone presses Play, and Play lists the game after those that start without extra files. Play and the homepage lead with a game that needs nothing.

Leave out build and understand until their destinations are ready. Each link is optional. Check the game with its actual release files on both desktop and mobile. A screenshot alone does not make a playable release.

A later course can explain one technique, a small playable version or the entire game. Keep the arcade URL and controls stable as that material grows. Label any differences between the teaching version and the game players encounter.
