<div align="center">

# FindThaGame

**A game discovery tool that helps users find video games based on fuzzy memories and partial details.**

Powered by the [IGDB API](https://api-docs.igdb.com/) and [Google Gemini](https://ai.google.dev/gemini-api).

[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg?style=for-the-badge)](./LICENSE)
![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Shadcn UI](https://img.shields.io/badge/shadcn%2Fui-000000?style=for-the-badge&logo=shadcnui&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

https://github.com/user-attachments/assets/a6e10484-587e-466a-a8de-b02ac710de9a
</div>

## Features

- 🔍 **Hybrid Multi-Query Search** - Combines strict phrase matching with broad keyword search
- ⭐ **Smart Scoring Algorithm** - Ranks results by relevance instead of just filtering
- 💾 **Save Favorites** - Bookmark games for quick access later
- 🔖 **Recent Searches** - Resume previous searches instantly
- 🎲 **Random Search** - Discover games with randomized filters
- 🌐 **Multi-language** - Localized interface and translated game summaries
- 📱 **Responsive Design** - Works on desktop and mobile

## How the Search Works

When you search, FindThaGame runs two parallel queries:

1. **Strict Query (limit 100)**: Searches for the full phrase in `name` and `alternative_names`.
2. **Broad Query (limit 300)**: Searches individual keywords across `name`, `alternative_names`, `summary`, and `keywords`.

Results are merged, deduplicated, scored, and the top 200 are returned.

## How the Scoring Works

The system calculates a **Total Score** for each game to determine its ranking. Instead of filtering games out, it adds or subtracts points based on how well they match the input.

The calculation happens in **4 steps**:

### 1. Text Score ($S_{text}$)

Checks if the search query appears in the game's text fields.

$$S_{text} = \text{BaseMatch} + (\text{KeywordHits} \cdot 0.4)$$

| Match Type | Field | Points |
| :--- | :--- | :--- |
| **Exact Match** | Title == Query | **+3.0** |
| **Partial Match** | Title contains Query | **+1.5** |
| **Keyword Field** | Matched in `keywords` | **+0.8** |
| **Alt Name** | Matched in `alternative_names` | **+0.5** |
| **Context** | Matched in `summary`/`storyline` | **+0.3** |

*Note: Determining the "BaseMatch" takes the highest scoring single match found.*

### 2. Metadata Score ($S_{meta}$)

Adds points if the game matches the selected filters (Genre, Theme, Mode, Perspective).

$$S_{meta} = \sum \frac{\text{Matching IDs}}{\text{Requested IDs}}$$

*Example: If 2 genres are selected and the game has both, it gets **+1.0** point.*

### 3. Multipliers ($K_{total}$)

Boosts or reduces the score based on critical constraints.

$$K_{total} = K_{plat} \cdot K_{cat} \cdot K_{status} \cdot K_{company}$$

| Filter | Logic | Multiplier | Result |
| :--- | :--- | :--- | :--- |
| **Platform** | Match | **x1.0** | Score stays same |
| | No Match | **x0.3** | Score drops 70% |
| **Category** | Main Game | **x1.0** | Score stays same |
| | DLC (Unwanted) | **x0.5** | Score drops 50% |
| **Status** | Cancelled | **x1.5** | Boost (only if selected) |
| **Company** | Developer | **x2.2** | Huge boost |
| | Publisher | **x1.8** | High boost |
| | Porting | **x1.3** | Medium boost |
| | Supporting | **x1.2** | Small boost |

### 4. Final Calculation

Combines the base score with multipliers and applies final bonuses/penalties.

$$FinalScore = ((S_{text} + S_{meta}) \cdot K_{total}) + A_{bonus}$$

Where $A_{bonus}$ contains:
- **Date:** $-0.1$ points for every year outside the range.
- **Age Rating:** $+0.2$ points if it matches.

## Getting Started

### Prerequisites

- Node.js 18+
- A [Twitch Developer](https://dev.twitch.tv/console/apps) application (for IGDB API access)

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/kbtale/findthagame.git
   cd findthagame
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Configure Environment**

   Add Twitch credentials and a [Google AI Studio API key](https://aistudio.google.com/apikey) to `.env.local`.

   ```env
   TWITCH_CLIENT_ID=your_client_id
   TWITCH_CLIENT_SECRET=your_client_secret
   GEMINI_API_KEY=your_google_ai_studio_key
   ```

4. **Run Development Server**

   ```bash
   vercel dev
   ```

   The Vercel CLI serves the frontend and API together. Use `npm run dev` for the frontend alone.

## AI configuration

Gemini is the default. Set `GEMINI_API_KEY` in Vercel for Preview and Production, then redeploy each environment. Keep keys on the server and never prefix them with `VITE_`.

| Optional variable | Purpose | Gemini default |
| --- | --- | --- |
| `AI_PROVIDER` | Select `gemini` or `groq` | `gemini` |
| `AI_MODEL` | Override all models unless a more specific variable is set | Use the defaults below |
| `AI_FILTER_MODEL` | Extract and refine filters | `gemini-3.6-flash` |
| `AI_FALLBACK_MODEL` | Retry eligible extraction failures once | `gemini-3.1-flash-lite` |
| `AI_QUERY_MODEL` | Translate search queries to English | `gemini-3.1-flash-lite` |
| `AI_TRANSLATION_MODEL` | Translate game text | `gemini-3.1-flash-lite` |
| `AI_TIMEOUT_MS` | Timeout per model request, from 1000 to 9500 ms | `9000` |

To use Groq, set `AI_PROVIDER=groq` and `GROQ_API_KEY`. Clear Gemini model overrides or replace them with Groq model IDs. Groq defaults to `openai/gpt-oss-120b` for filters and queries and `openai/gpt-oss-20b` for retries and game translations. Retries stay with the selected provider.

## Credits

- Game data provided by [IGDB API](https://api-docs.igdb.com/)
- Description search and translations powered by [Google Gemini](https://ai.google.dev/gemini-api) or [Groq AI](https://groq.com/)
- Created by [Carlos Bolivar](https://github.com/kbtale)

## Contributing
 
Contributions are always welcome! Please check out the [Contributing Guide](./CONTRIBUTING.md) and [Code of Conduct](./CODE_OF_CONDUCT.md) before submitting a Pull Request.

If you encounter any security issues, please refer to our [Security Policy](./SECURITY.md).

## Support

If this tool helped you find a lost memory, consider [buying me a coffee](https://ko-fi.com/U7U11S2E9Q) ☕

## License

This project is licensed under the **GNU General Public License v3.0** - see the [LICENSE](./LICENSE) file for details.

<div align="center">
  <i>Disclaimer: This app is not affiliated with IGDB or Twitch.</i>
</div>
