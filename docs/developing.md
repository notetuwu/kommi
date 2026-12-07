# Developing Kommi

```
npm install
npm run dev
```

The app opens on port 5173 or the next free one. A fresh database starts with the setup page; in development the setup code is `dev`. Data lives in `data/`, saved connection keys in `config/`. Delete both to start over.

- `npm run check` runs everything a change has to pass: the typecheck, the linter and the tests.
- `npm test` checks the translation files and runs the tests in `tests/`. They start an empty site inside the test, with no server or network. `npm run test:watch` reruns them as you edit.
- `npm run lint` reports problems; `npm run format` fixes layout and import order. The rules are in `biome.jsonc`, each with its reason. No file may be longer than 200 lines.
- `npm run build` typechecks and builds the front end and the server.
- **Stack:** React and Vite in `src/`, a Hono server with SQLite in `server/`, and what both share in `shared/`. One Node process, with Caddy in front for HTTPS.

## Where things go

Files are grouped by what they are for, not by what kind of file they are. A new file goes next to the files it works with. When a folder passes about fifteen files, split it.

- **`server/`**: one folder per feature (`commissions/`, `tracking/`, `requests/`, `payments/`, `mail/`, `site/`, `look/`, `stream/`, `accounts/`, `files/`), each holding its logic and its routes side by side. A file of routes is named `something.routes.ts`. `core/` holds what every feature uses: the database, errors, validation, security. Only `index.ts`, `app.ts` and `api-type.ts` sit at the top.
- **`src/`**: pages in `pages/`, with a folder of parts for each page that has any. The Settings page has one folder per tab. What several pages use has its own folder (`ui/`, `chat/`, `pictures/`, `look/`, `stages/`, `services/`, `editor/`, `api/`).
- **`src/styles/`**: one stylesheet per part of the interface, in folders. `index.css` lists them all, and its order decides which rule wins.
- **`shared/`**: types and schemas that both sides use.

## How the code should read

`npm run format` settles spacing and import order. The rest is up to whoever writes the code:

- **Paragraphs.** Inside a function, a blank line separates the steps: read the input, ask the database, shape the result, answer. A blank line goes before the final `return` and around any block that spans several lines.
- **Name the steps.** A query goes into a variable or a function of its own before its rows are mapped; it is not wrapped in brackets and a cast with `.map()` on the end. A long SQL statement gets one clause per line.
- **No choice inside a choice.** `a ? b : c ? d : e` is not allowed (the linter refuses it). Write `if` lines that return, in a small function with a name.
- **Short files.** No file may be longer than 200 lines. One that gets there is doing two jobs: split it.

## Making a release

Work happens on `main`. People install and update from the `release` branch, which only moves when a version is published. Never push to `release` by hand.

1. Add a `## 1.2.0` section to the top of `CHANGELOG.md`.
2. Run `npm version 1.2.0 --no-git-tag-version` and commit both.
3. Run `git tag v1.2.0` and `git push origin main v1.2.0`.

GitHub then tests the tag (`.github/workflows/release.yml`). If that passes, it moves `release` to it and publishes the version with the notes from the changelog. If not, nothing changes for anyone: fix it and release the next number.

## How a feature is put together

The waitlist is the smallest complete example; follow it when adding something new.

1. **Schema** (`shared/schemas/waitlist.ts`): what a form sends, written once with [Zod](https://zod.dev). The form and the server both check against it.
2. **Route** (`server/requests/waitlist.routes.ts`, with its logic in `server/requests/waitlist.ts`): `validate('json', schema)` checks the request before the route runs. New groups of routes are added to the lists in `server/api-type.ts`.
3. **Client** (`src/api/`): the typed client in `client.ts` knows every route's address, input and answer from the server's own code, so a typo or a renamed field is a compile error. Each call is one line in `public.ts`, `account.ts`, `commissions.ts` or `site.ts`.
4. **Loading and saving**: everything the pages load is listed in `src/api/queries.ts`, and `useQuery(queries.something())` is the only way to load it. Every change goes through `useSave` (`src/api/save.ts`), which calls the server, puts the answer in place and reports problems. Both are built on [TanStack Query](https://tanstack.com/query), and pages never keep their own copy of what the server has.
5. **Form** (`src/pages/home/Waitlist.tsx`): [React Hook Form](https://react-hook-form.com) with the schema as its resolver. For a dialog with numbers and switches, see `src/pages/admin/settings/offers/TypeEditor.tsx`.
6. **Test** (`tests/waitlist.test.ts`): named cases that call the routes through the same typed client.

Every form is in this style; the message boxes (`src/chat/composer.tsx`) are not forms and keep their own text.
- **Languages:** the pages clients see follow the visitor's browser language (English and German so far; the dashboard is English). To add one, copy `src/locales/en`, translate it, and add it to `src/i18n.ts`.
- **Settings in `.env`:** see `.env.example`. Keys set there override the ones saved in the dashboard.
