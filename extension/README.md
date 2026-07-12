# Study Agent HUD extension

1. In the app folder, run `npm run db:push` and `npm run db:generate` after the new `DailyTask` model is added.
2. Open `chrome://extensions` (or Edge's extensions page), enable **Developer mode**, click **Load unpacked**, then select this `extension` folder.
3. Open the extension's **Details** page, choose **Extension options**, and set the Study Agent URL (normally `http://localhost:3000`).
4. Open the Study Agent website, click **Copy HUD connection code** in the left sidebar, and paste it into the extension options.
5. Browse any regular website. Hover or click the violet checkmark in the top-left to see, add, and tick off today's tasks.

Chrome deliberately does not allow extensions to inject onto protected pages such as `chrome://` pages, the Chrome Web Store, or some browser PDF viewers.

This is a hackathon prototype. The task endpoint accepts a user ID from the extension; use real authentication and an extension-specific token before production.
