<p align="center">
  <img src="docs/images/game-scroller-logo.png" alt="Game Scroller logo" width="112">
</p>

<h1 align="center">Game Scroller</h1>
<p align="center">Turn. Choose. Play.</p>
<p align="center">Browse your installed games with a Stream Deck + dial.</p>

![Game Scroller on Stream Deck +](docs/images/game-scroller-dial.png)

Game Scroller, formerly **SteamScroll**, puts your installed games on the dial. Turn to choose a game, then press to launch it through its launcher.

> **Version 3.1.1.0:** the current source and installation package are available in this repository. The Elgato Marketplace listing still provides the earlier SteamScroll release; the rebranding and Marketplace update are pending.

## What's new in 3.1.1.0

**Fixed issue with Steam files.** Updated the plugin to handle Steam's new way of storing game data. Game Scroller now reads both the new split cache and the previous single file. If metadata is unavailable, unclassified entries appear under Games.

## One dial, your libraries

The **Game Scroller** action brings **Steam**, **Epic Games** and **Battle.net** together. Select all three, any combination, or just one launcher. Each dial keeps its own selection, collection and scroll direction.

- **Automatic Steam detection:** Steam's registered installation and library folders are found automatically, including libraries on other drives.
- **Local discovery:** Epic and Battle.net games are read from local installation records.
- **Scroll through your games:** browse the library to quickly select the game you want.
- **Click to launch:** Click the dial to launch the game.

## Choose your libraries

Select the launchers to show, refresh the library, or reverse the scroll direction. Steam type filters apply only to Steam games, tools and applications. An optional Steam-folder custom location fallback is available under Advanced.

<p align="center">
  <img src="docs/images/game-scroller-settings.png" alt="Game Scroller settings: launcher selection, reverse scrolling, Steam type filters and collections" width="480">
</p>

## Keep your favorites together

Create a collection containing games from different launchers. A dial shows games that match both its selected libraries and its chosen collection.

<p align="center">
  <img src="docs/images/game-scroller-collections.png" alt="A shared collection with games from Steam, Epic Games and Battle.net" width="480">
</p>

## Launcher support

Games must be installed locally. No account credentials are collected by Game Scroller.
