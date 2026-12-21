import { Global } from './global';

/** The public PlantUML server. Used when the zion-docs.plantumlServer setting is empty or invalid. */
export const DEFAULT_PLANTUML_SERVER = 'https://www.plantuml.com/plantuml';

/**
 * The PlantUML server from the zion-docs.plantumlServer setting, without a trailing slash.
 * The text of every diagram is sent to it. Only plain http(s) URLs are accepted, because the
 * Markdown editor puts this value into an <img> tag.
 */
export function getPlantumlServer(): string {
    const value = String(Global.getConfig<string>('plantumlServer') ?? '').trim().replace(/\/+$/, '');
    return /^https?:\/\/[^\s"'<>]+$/i.test(value) ? value : DEFAULT_PLANTUML_SERVER;
}
