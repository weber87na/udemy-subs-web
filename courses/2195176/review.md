# Chrome Extension Development2195176翻譯審閱
Codex完整閱讀逐堂字幕直譯台灣繁中，無翻譯API；只翻字幕，未安裝套件、修改既有字幕外掛或Chrome設定，未開Chrome。
## 前七堂232句
擴充功能/背景指令碼/內容指令碼/選項頁面/事件/監聽器與listener/型別定義/manifest.json/npm/Node.js/VSCode一致。Source由MV2影片插入MV3更新片段，先說manifest2再3、background.scripts/persistent舊方式與service_worker新版，以及後面backgroundpage/alert的舊示範都照原課順序保留，未改寫教程或聲稱MV3都可直接使用。20243804:26thanjustask接27buttrytoanswer恢復不只是問而試幫人。20363013persisting/messagepassing/darkmode由課綱還原。13521784:56bookmarksavedinthemanifestfile依下句Inthepermissions語法判是bookmarksaved. Inmanifestfile,permissions...斷句，中文分開避免誤譯書籤存manifest。所有課程publish/permission/npm操作只是字幕，未執行。

## 第二章其餘五堂312句
ContentScripts/matches/exclude_matches/run_at/window.onload/querySelector/#end/ytd-app/HTMLCollection第一項/背景黑色/HTTPS與XSS條件、Popup/16,48,128icons/default_title/default_popup/browser_action→action、ZIP不是RAR/CRX/發布版本號與商店流程全文直譯。youtube.com/watch先首頁SPA換影片仍存在而refresh才排除的限制完整，未改成導航即注入的新功能。講師把matches稱glob、document_end稱renderingfinished、圖示active匹配解釋、背景page/alert舊方式仍照源教學不冒稱當前API正確。13521798:7 1648128依同課明述16/48/128分隔；popup.js、_blank識別字依JS/target含義恢復。13521800:53 majorcontent由商店成熟內容欄位脈絡解adult成人內容。5美元/20外掛/Android25美元/免費改收費/WebStorePayments/公開不可改私有/約1h審核/GoogleAnalytics商店舊功能一律是錄製時講師說法，不查改現行條款，更未付款/發布/登入/改權限。

## 第三章前3堂376句
Storage local/sync/get/set/非同步callback/keyvalue/checkbox.checked/TrueFalse/AutoApply/未加密與quota102KB120writepermin、local5000KB=5MB按錄製時原述，不換現行規格。window.onload建立再讀設定/無設定undefined後存purple/取消勾選不啟用條件完整。14285742:39can'tsee但40checkboxisappended與後文文字確認看得到，按局部連讀cansee校復。檔名background-messaging/content-messaging/content-requests與darksettingID連字號/大小寫未畫面核對，不聲稱原碼可直接複製。訊息一次性vs長連線/雙向/runtime.sendMessage/onMessage/request-sender-response/tabs.query(active:true,currentWindow:true)/tabs[0].id/初始化早於listener故收不到/改onMoved觸發及安全條件全部保留。來源把sender callback與背景sendResponse當同函式傳遞之教學簡化保留歸屬，未補新教程；bookmarks移動原字幕偶叫tab/remove依同堂onMoved明確恢復移動，不刪除使用者任何書籤。XHR同源/host_permissions MV3插段/readyState4/status200/同物件第二請求覆寫/asyncfalse依序的原課方法照譯，不改現行跨來源內容指令碼權限行為或鼓勵同步XHR。beta與Thomas使用者名照口述，不杜撰完整API URL。未真的發GitHub請求或修改storage/套件/瀏覽器。

## 國際化與TypeScript306句
_locales/en/de/messages.json/message/default_locale/__MSG_變數名稱__/chrome.i18n.getMessage/語言fallback/各locale鍵名必同與script不帶prefix、TypeScript/tsconfig.json/compilerOptions/outDir=dist/allowJs/targetES5/include巢狀/asHTMLInputElement與HTMLElement/style/checked/tsc/npmrunbuild/型別移除與const→var全文翻譯。20322251appname/appdescription/enabledarkmodetext的精確大小寫/底線口述無法判斷，用口述鍵名而不杜撰可複製完整key，前後同鍵必要條件清楚。德文Sprache由語言設定上下文恢復，Dunklinmodels不猜確切德文片語，只說深色模式的德文。課程示範GoogleTranslate是原課內容照譯，本批字幕仍全由Codex直譯，沒有實際呼叫Google或其他翻譯API，也未改使用者Chrome語言重啟瀏覽器。25110356callbacks的原課概括保留，HTMLElement型別斷言非執行階段轉物件，用型別斷言措辭避免誤稱DOM改變；未自行增加null檢查程式教學。沒有真的編譯/裝TypeScript/改gitignore或刪任何檔案。

## 第四章後兩堂265句
Webpack/module.exports/entry/output/[name]/path.resolve/glob.sync/ts-loader用途/copy-webpack-plugin/patterns/context/ignoreTypeScript/force覆寫/dist/package.json build webpack --mode production/optimization.minimize=false/splitChunks.chunks=all全文翻譯。25118912 TypeScriptloader套件精確口述不清，譯文保留loader用途不捏造npm套件名，未補完整regex或entry產生程式。content與content-messaging各自覆寫window.onload→改setTimeout300ms的原課修法照譯，不改成新事件機制。ManifestV3遷移manifest_version3/host_permissions/action/chrome.action/@types/chrome0.0.75→0.0.133/移除persistent/合併background-service_worker字串/終止重設全域變數完整。2021Jan推出、V2猜2021年底/2022初停用與目前文件更新/遠端code限制等皆錄製時說法，沒有當作2026現況。background對網頁DOM分工以網頁DOM表達，沒有誤稱MV2背景頁本身不能有DOM。未實際刪dist/指令碼、安裝依賴、建置課程專案、改manifest或操作Chrome。

## 全課正式驗收
19影片1491句、4文章完整；root已逐堂完整閱讀後直譯，build/check hash/句數/非空/時間軸round-trip通過，quality-audit0旗標。四章各最長講座首/中/末/最長句共16組另抽查存chrome-extension-course-qa-samples.json。無未解旗標；原課Chrome/NPM/GoogleTranslate操作均只翻字幕，未執行。合併候選版用資料與DOMfixture檢查，非實際安裝外掛播放驗證。
