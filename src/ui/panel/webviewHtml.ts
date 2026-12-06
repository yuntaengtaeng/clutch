/** 웹뷰 HTML 틀, vscode API 없이 smoke 하네스와 공유 */
export const webviewHtml = (assets: {
  cspSource: string;
  nonce: string;
  cssHref: string;
  scriptSrc: string;
}): string => `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${assets.cspSource}; font-src ${assets.cspSource}; script-src 'nonce-${assets.nonce}';">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="stylesheet" href="${assets.cssHref}">
</head>
<body data-vscode-context='{"preventDefaultContextMenuItems": true}'>
  <div id="root"></div>
  <script nonce="${assets.nonce}" src="${assets.scriptSrc}"></script>
</body>
</html>`;
