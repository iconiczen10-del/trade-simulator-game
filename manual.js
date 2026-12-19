// manual.js - Plain-language player manual sections

export const MANUAL_SECTIONS = [
  {
    title: "Goal",
    lines: [
      "Compete against other traders in real time and push them into bankruptcy.",
      "When 2 or more traders have joined and only one active trader remains, that last trader standing wins the round.",
      "After a round ends, the exchange resets 30 seconds later for a fresh round.",
    ],
  },
  {
    title: "Cash & Bankruptcy",
    lines: [
      "Every trader starts with 10,000 in cash.",
      "Your net worth equals your cash plus the current value of all shares you hold.",
      "If your net worth falls below 10% of starting cash (1,000), you are eliminated. Eliminated players can watch the market and chat, but cannot trade.",
    ],
  },
  {
    title: "Trading",
    lines: [
      "Buy and sell whole shares only (integers from 1 to 1,000,000) at the current live price.",
      "All trades execute immediately with zero fees.",
      "Click any stock in the Market list or Holdings list to focus its chart and trade controls.",
    ],
  },
  {
    title: "Command Line",
    lines: [
      "buy TICKER QTY — buy whole shares of a stock (example: buy AERO 10).",
      "sell TICKER QTY — sell whole shares you own (example: sell AERO 5).",
      "select TICKER — focus a stock chart (example: select QBIT).",
      "help — print command usage in the Event Feed.",
      "Use Up/Down arrows for command history and Tab to autocomplete commands or tickers.",
    ],
  },
  {
    title: "Accounts & Login",
    lines: [
      "Create a new trader with a unique name (3-16 characters) and password (6-64 characters).",
      "Use the Log in tab to resume an existing account during the current round.",
      "Click Log out to sign out on this device; your trader stays in the round with all cash and shares intact.",
      "Only your session token is saved in this browser. Your password is never stored or shown to anyone.",
    ],
  },
  {
    title: "Public Profiles",
    lines: [
      "Click any player on the Leaderboard to open their public profile.",
      "All players' cash, net worth, share holdings, and recent trades are public to everyone in the round.",
      "Open profiles refresh automatically every 3 seconds until you close them.",
    ],
  },
  {
    title: "World Chat & Moderation",
    lines: [
      "Send messages to all joined traders using the World Chat box and press Enter.",
      "Player messages are capped at 300 characters with a short cooldown between messages.",
      "Messages over 400 characters collapse automatically with a show more / show less toggle.",
      "Tradegod can remove players from a round. Removed players are disconnected and blocked from using that name until the next round.",
    ],
  },
];
