# Tests

    node --test 'flashcards/tests/*.test.ts'

The rules tests use a made-up database in a temporary folder and read the real cards. The second deck's tests use the made-up entries in `fixtures/entries/`, written by the nightly job's own code, so no test reads a real entry. Where `places.ts` holds no real folder, set `CARDS` to the `content/` folder of the card project.

The screen tests skip unless `FLASHCARDS_LAB` names a tool folder outside this workspace. They run the panel in the iPhone app's own page code, in WebKit. To make that folder:

1. `pnpm add playwright-core@1.66.1 esbuild @electron/asar typescript@5.9.3 zod htmlparser2`. TypeScript 7 does not work with the app's compiler.
2. `node node_modules/@electron/asar/bin/asar.mjs extract <app resources>/app.asar asar`
3. `PLAYWRIGHT_BROWSERS_PATH=$PWD/browsers node node_modules/playwright-core/cli.js install webkit`
4. If WebKit names missing libraries, get each with `apt-get download`, unpack with `dpkg -x`, and copy the files into the `sys/lib/` or `lib/` folder of each `browsers/webkit-*/minibrowser-*`.

Each screen test stops its helper process. After a crash, check that no `panelProcess.js` is left, because one uses a whole processor core.
