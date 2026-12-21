import * as fs from 'fs';
import * as path from 'path';
import { readSteamMetadata } from './steam-shards';
import { SteamAppInfoFetcher } from './SteamAppInfoFetcher';
import { SteamGameWithType } from "./types";
import streamDeck from '@elgato/streamdeck';
const logger = streamDeck.logger.createScope("steamgamests"); // Replace with your actual logger

/**
 * Retrieves the paths of Steam library folders from `libraryfolders.vdf`
 * @param customSteamDir Custom Steam installation directory
 * @returns Array of library paths
 */
function getLibraryPaths(customSteamDir: string, warnings: string[]): string[] { 
    // Default to the standard Steam path if none is provided
    let steamDir = customSteamDir || "C:/Program Files (x86)/Steam";
    

    // Normalize the path: Remove any trailing slashes to avoid double separators
    steamDir = steamDir.replace(/[\\/]+$/, "");

    // Construct the full path
    const steamConfigPath = `${steamDir}\\steamapps\\libraryfolders.vdf`;
    logger.info(`Using Steam config path: ${steamConfigPath}`);

    try {
        const vdfContent = fs.readFileSync(steamConfigPath, 'utf-8');
        const libraryPaths: string[] = [];

        const matches = vdfContent.match(/"path"\s+"([^"]+)"/g);
        if (matches) {
            matches.forEach((match) => {
                const [, libraryPath] = match.match(/"path"\s+"([^"]+)"/) || [];
                if (libraryPath) libraryPaths.push(libraryPath);
            });
        }

        logger.info(`Found library paths: ${libraryPaths.join(", ")}`);
        return libraryPaths;
    } catch (err) {
        warnings.push("Cannot read Steam's steamapps/libraryfolders.vdf. Check the Steam installation folder.");
        logger.error("Error reading libraryfolders.vdf:", err);
        return [];
    }
}

/**
 * Retrieves a list of installed games from the Steam library folders.
 * @param customSteamDir Custom Steam installation directory
 * @returns Array of installed games with app IDs and names
 */
function getInstalledGames(customSteamDir: string, warnings: string[]): { appid: string; name: string }[] {
    const libraryPaths = getLibraryPaths(customSteamDir, warnings);
    const installedGames: { appid: string; name: string }[] = [];

    libraryPaths.forEach((libraryPath) => {
        const appsPath = path.join(libraryPath, "steamapps");
        let acfFiles: string[];
        try { acfFiles = fs.readdirSync(appsPath).filter(file => /^appmanifest_\d+\.acf$/i.test(file)); }
        catch { warnings.push("Steam library inaccessible: " + appsPath); return; }



        acfFiles.forEach((file) => {
            let acfContent: string;
            try { acfContent = fs.readFileSync(path.join(appsPath, file), 'utf-8'); }
            catch { warnings.push("Cannot read Steam manifest " + file); return; }
            const appidMatch = acfContent.match(/"appid"\s+"(\d+)"/);
            const nameMatch = acfContent.match(/"name"\s+"([^"]+)"/);

            if (appidMatch && nameMatch) {
                installedGames.push({
                    appid: appidMatch[1],
                    name: nameMatch[1]
                });
            }
        });
    });

    logger.info(`Installed games found: ${installedGames.length}`);
    return installedGames;
}

/**
 * Retrieves Steam games with types and their associated icons.
 * @param customSteamDir Custom Steam installation directory
 * @returns Promise resolving to an array of SteamGameWithType objects
 */
export async function getSteamGamesWithTypes(steamDir = "C:/Program Files (x86)/Steam", warnings: string[] = []): Promise<SteamGameWithType[]> {
    const installed = getInstalledGames(steamDir, warnings);
    const cache = path.join(steamDir, "appcache");
    const ids = new Set(installed.map(game => Number(game.appid)));
    const metadata = await readSteamMetadata(cache, ids, file => new SteamAppInfoFetcher().fetchAppInfo(file));
    const missing = ids.size - metadata.size;
    if (missing) warnings.push("Steam cache missing or unreadable for " + missing + " entries. Showing unclassified manifests under Games.");
    logger.info("Steam metadata: " + metadata.size + "/" + ids.size + " installed entries classified.");
    warnings.forEach(warning => logger.warn(warning));
    return installed.map(game => {
        const info = metadata.get(Number(game.appid));
        const dir = path.join(cache, "librarycache", game.appid);
        let hash = info?.iconPath;
        if (!hash || !/^[a-f0-9]{40}$/i.test(hash) || !fs.existsSync(path.join(dir, hash + ".jpg"))) {
            try { hash = fs.readdirSync(dir).find(f => /^[a-f0-9]{40}\.jpg$/i.test(f))?.slice(0, -4); }
            catch { hash = undefined; }
        }
        return { ...game, type: info?.type || "Unclassified", icon: hash ? path.join(dir, hash) : "imgs/noiconplaceholder.jpeg" };
    }).sort((a,b) => a.name.localeCompare(b.name));
}
