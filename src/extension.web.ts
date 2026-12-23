/**
 * Web extension host entry (`package.json#browser`).
 * Desktop-only: HTTP, Git History, clipboard paste, Java decompile, archive viewer.
 */
import * as vscode from 'vscode';
import { Global } from './common/global';
import { FileUtil } from './common/fileUtil';
import { setExtensionHostContext } from './common/extensionHost';
import { ReactApp } from './common/reactApp';
import { MarkdownEditorProvider } from './provider/markdownEditorProvider';
import { OfficeViewerProvider } from './provider/officeViewerProvider';
import { WebUnsupportedViewerProvider } from './provider/webUnsupportedViewerProvider';
import { HtmlService } from './service/htmlService';
import { MarkdownService } from './service/markdownService';
import { switchCsvEditor } from './service/csvService';
import { TelemetryService } from './service/telemetryService';
import { activateXml } from './provider/xml';
import { activateYaml } from './provider/yaml';
import { IconService } from './service/icon/iconService';

export async function activate(context: vscode.ExtensionContext) {
	setExtensionHostContext();
	await Global.init(context);
	TelemetryService.init(context);
	await IconService.getInstance().init(context);
	FileUtil.init(context);
	ReactApp.init(context);
	activateYaml(context);
	activateXml(context);

	const viewOption = { webviewOptions: { retainContextWhenHidden: true } };
	const markdownService = new MarkdownService(context);
	const markdownEditorProvider = new MarkdownEditorProvider(context, { isWeb: true });
	const viewerInstance = new OfficeViewerProvider(context);
	const webUnsupportedViewer = new WebUnsupportedViewerProvider(context);

	context.subscriptions.push(
		vscode.commands.registerCommand('zion-docs.markdown.switch', (uri) => { markdownService.switchEditor(uri); }),
		vscode.commands.registerCommand('zion-docs.csv.switch', (uri) => { switchCsvEditor(uri); }),
		vscode.commands.registerCommand('zion-docs.html.preview', (uri) => HtmlService.previewHtml(uri, context)),
		vscode.window.registerCustomEditorProvider('zion-docs.markdownViewer', markdownEditorProvider, viewOption),
		vscode.window.registerCustomEditorProvider('zion-docs.markdownPreview', markdownEditorProvider, viewOption),
		...webUnsupportedViewer.bindCustomEditors(viewOption),
		...viewerInstance.bindCustomEditors(viewOption),
	);
}

export function deactivate() { }
