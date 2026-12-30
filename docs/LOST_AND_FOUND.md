# Lost & Found

## Running the board

The public board lives at `/community`. Each post has a stable URL. The private moderation console lives at `/community/review`. The API and database use the same origin as the app. For local integration testing use Vercel's development server or a preview deployment. A standalone Vite server only serves the frontend.

1. In Vercel Storage, locate the connected Neon database. Give Preview a separate empty database with synthetic data. Confirm the server receives the corresponding pooled `DATABASE_URL` in each environment. Keep these settings out of client environment variables.
2. Run [community.sql](../db/community.sql) once in the target database with a migration role. Use a separate runtime role with table access limited to the board. The script creates new objects in a transaction and does not drop existing tables. Run `select board_cleanup();` daily through the database scheduler to remove expired throttling records, rejected submissions older than 30 days and moderation history older than 90 days. Reports are flags on posts, cleared by moderation or deletion.
3. Use a password manager to generate a different high-entropy random access key for each moderator and environment. Keep the raw key in that moderator's password manager. Compute its SHA-256 digest locally. A local Node command that generates a key and prints its digest is provided below. Run it only in a private terminal. Do not put raw keys in source control, build logs or chat.
4. Set the server variable `BOARD_MODERATORS` to a JSON object mapping reviewer names to lowercase 64-character hex digests. For example, replace the placeholder in `{"alice":"<digest>"}`. The console sends the entered key over HTTPS on each review request and keeps it in memory until sign-out or navigation. Remove an entry and redeploy to revoke access.
5. Start with `BOARD_ENABLED=false`, deploy, and sign into the review console. A working empty queue confirms access. Enable `BOARD_ENABLED=true` in Preview and redeploy. Test submissions, review, reporting and deletion there before enabling Production. Disabling submissions leaves published stories, reporting, owner deletion and moderation available.

```sh
node -e "const c=require('node:crypto');const k=c.randomBytes(32).toString('hex');console.log('Key',k);console.log('Digest',c.createHash('sha256').update(k).digest('hex'))"
```

Keep private management links out of diagnostics. Opening a link removes its secret from the address bar and exchanges it for a secure, HTTP-only cookie valid for 30 days. Reopen the saved link to regain access after expiration. The database stores a hash of the session credential. No public route should return it.

## Product design

Help someone recognize a forgotten game, then let them tell the story of finding it. A player can also share a discovery directly. Both paths belong on the same board from launch.

**Publication rule**\
Every story and every request for help requires human approval before anyone else can see it. New public text, including an edited clue or a follow-up story, always goes back through review.

## What players see

Add **Lost & Found** to desktop and mobile navigation. At `/community`, offer two tabs with direct links, each with its own action. Preserve the selected tab and scroll position when players return from a game.

| | Still looking | Found it |
| --- | --- | --- |
| Entry | **Ask the community** on the board and below unsuccessful searches | **I found it!** on game pages or **Share a discovery** on the board |
| Prompt | What detail would someone else recognize? | What made you realize this was the one? |
| Required | A clue, up to 500 characters | A game selected from IGDB and a story, up to 500 characters |
| Optional | Platform, approximate years played, nickname | Time spent looking, original clue, nickname |
| Reader action | Suggest a game | Open the game, react or share |

Show a preview of exactly what will become public. Use Anonymous by default. Let authors explicitly copy and edit their last description. Never attach search history, saved filters or private search text automatically. Keep drafts intact if submission fails.

### One example, from clue to discovery

> **Still looking**\
> I delivered pizzas on a timer. My brother said there was more to the game but he never let me do anything else.\
> PS2 · Played around 2005\
> **Suggest a game**

A reader suggests *Spider-Man 2*. The author recognizes the cover and selects **That's it!**. They can add a follow-up for review.

> **Found it**\
> **Spider-Man 2** · PlayStation 2\
> I sent my brother the pizza music. He called me within a minute.\
> **Read the original clue** · **I played this too**

Use a single permanent link, `/community/$postId`, throughout. Preserve the original clue and credit the community for the solve. Someone who finds the answer independently can choose the game themselves.

### Visual direction

- Keep the site's heavy outlines, offset shadows, typography and dotted accents. Use compact horizontal cards with small covers for discoveries and text-first cards for clues. Show two columns on wide screens and one on mobile. Expand full stories on demand.
- Keep the game search central. Below the home search box, show up to three compact approved discoveries once three exist. On game pages, show approved stories for that game only when available.
- Let the console cat celebrate a confirmed find, with a still pose for reduced motion. Use Lucide icons with translated labels for actions. No emoji in code or UI, no badges, ranks or achievement stickers.
- Offer fixed reactions such as **I played this too**, **That made me laugh** and **I remember now**. Keep open comments, uploads, direct messages and links out of the initial release.
- Translate the interface across all existing locales. Preserve each author's original wording and language. Allow filtering by language while keeping all languages available.

## From submission to publication

1. **Submit privately.** Store a pending submission. Show “Thanks! A moderator will review this before it appears.” Give the author a private management link to check status, withdraw, delete or resolve their post without registering. Explain that anyone with the link can control the post and that losing it means losing access.
2. **Review both queues together.** A signed-in moderator sees the oldest pending items first, with filters for type and language. Display the proposed public card, game reference and changes from any approved version. Approve, reject with a reason, or hold for language review. Reject spam, harassment, identifying details, unsafe content and off-topic submissions. Record who decided and when. No automatic approval.
3. **Invite guesses.** Let readers search the existing game catalog and submit one game ID per suggestion. Verify it against IGDB, deduplicate by post and game, and show the suggestion privately to the author. No reader-written text. Only the confirmed, reviewed answer becomes public.
4. **Resolve safely.** When the author confirms a game, pause suggestions and queue the proposed discovery for review. Keep the approved clue visible until approval. On approval, move the same post to Found it with the game and optional story. On rejection, reopen suggestions and retain the original clue. A rejected edit never overwrites approved content.
5. **Handle reports.** Offer a report action on every public post. Moderators can hide immediately, restore or remove content. Removal must affect direct links, feeds, counts and game pages together. Keep reports private. Let authors delete without waiting for review.

## Implementation on Vercel

Use the existing React app, TanStack Router, Vercel functions, IGDB client and **Neon Postgres**. Favorites and recent searches stay in the browser. The board has no dependency on Gemini availability.

- Check Vercel Storage for an existing connected Neon database and confirm the server-side connection variable, normally `DATABASE_URL`. Reuse that connection when available. Keep credentials out of Vite and client responses. Use an isolated preview database with synthetic data. Verify its source before enabling automatic branching to avoid copying private submissions into previews. See [Neon's Vercel integration guide](https://neon.com/docs/guides/vercel-managed-integration).
- Use versioned SQL migrations, the Neon serverless driver and parameterized queries. Separate moderator permissions from public access. Require authenticated, allowlisted moderator identities and enforce permissions on every server request.
- Store posts with an approved revision reference, separate pending revisions, game suggestions, reactions, reports and moderation decisions. Keep review status separate from whether a game has been identified. Publish and resolve in one transaction. Reject stale decisions and duplicate submissions.
- Expose public reads through an approved-only query shared by lists, details, counts and embeds. Paginate by publication time and ID. Keep management and moderation responses private and uncached. Store only a hash of each random management secret. Exchange it from the link fragment for a secure session and clear the fragment. Exclude secrets and submission text from logs and analytics.
- Validate lengths and game IDs server-side. Limit submission, suggestion, reaction and report rates across function instances. Accept plain text only. Restrict reactions to preset values and allow toggling. Define retention periods for rejected material, reports and moderation records before launch.

## Delivery and verification

| Deliverable | Ready when |
| --- | --- |
| Database and moderation | An authorized reviewer can approve or reject both submission types. Pending, rejected and hidden content stays private even by direct URL. |
| Board and submission forms | Both entry paths work anonymously, including on mobile. Saving a draft, retrying a failed request and deleting a post are tested. |
| Community answers | A reader can suggest a game, only the author can confirm it, and approval moves the post exactly once without breaking its link. |
| Site integration | Home and game snippets, reactions, reports and sharing work. A board outage leaves regular search and game pages usable. |
| Launch | Verify permissions, concurrent reviews, reporting and deletion with separate browser sessions. Check keyboard navigation, reduced motion, mobile layouts and RTL. Run lint, tests, locale checks and production build. Start with genuine submissions only. |

Keep submissions disabled until review access and reporting work. Launch both tabs together. Consider a daily guessing game and downloadable memory cards later, with explicit author consent for reuse.
