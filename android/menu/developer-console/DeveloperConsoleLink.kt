package com.indoone.menu.developerconsole

/**
 * The way into the developer console, from inside the app.
 *
 * The console is a page on our own site, and until now the only way to reach it from the app was
 * to leave: open a browser, type the address, sign in again. A person who wants to make an API
 * key should not have to know the URL.
 *
 * It opens in the app's own browser (InAppBrowserScreen), not in whatever browser the phone has,
 * so the conversation and the session stay where they were - the same reason a link in a reply
 * opens there.
 *
 * This lives in its own folder because that is how every screen in this app is kept: one folder
 * per feature, so a change to this one cannot reach into another.
 */
object DeveloperConsole {

    /**
     * Where the console lives.
     *
     * Under /app/, not at the root: the site serves the landing page at / and the app at /app/,
     * and the console is built inside the app's tree - so the root path is a 404.
     *
     * The trailing slash matters: the page is a directory index, and without it the server
     * answers with a redirect that the in-app browser follows into a second load.
     */
    /**
     * inApp=1 tells the console it was opened from the app, so it does not put up a sign-in
     * screen for someone the app has already signed in - it waits for the token instead.
     */
    const val URL: String = "https://sankalp.indoworkspace.in/app/developers/console/?inApp=1"

    /** The label on the menu row, and in the browser's title bar while it loads. */
    const val TITLE: String = "Developer console"
}
