
// chrome.webNavigation.onBeforeNavigate.addListener(
//   async (details) => {
//     if (details.frameId !== 0) return
//     if (!details.url.startsWith("file://")) return
//     if (!details.url.toLowerCase().endsWith(".pdf")) return

//     const viewerUrl =
//       chrome.runtime.getURL("tabs/pdf-viewer.html") +
//       "?file=" +
//       encodeURIComponent(details.url)

//     await chrome.tabs.update(details.tabId, { url: viewerUrl })
//   },
//   { url: [{ schemes: ["file"] }] }
// )

// // Inject content script into the viewer page after it loads
// chrome.webNavigation.onCompleted.addListener(
//   async (details) => {
//     if (details.frameId !== 0) return

//     const viewerUrl = chrome.runtime.getURL("tabs/pdf-viewer.html")
//     if (!details.url.startsWith(viewerUrl)) return

//     await chrome.scripting.executeScript({
//       target: { tabId: details.tabId },
//       files: ["content.js"] // Plasmo's built content script filename
//     })
//   }
// )