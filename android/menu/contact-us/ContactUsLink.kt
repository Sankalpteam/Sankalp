package com.indoone.menu.contactus

/**
 * How to reach us, from inside the app.
 *
 * The contact section has always existed - it is on the landing page, with Sankalp's own inbox and
 * the Instagram account - and the only way to find it from the app was to leave, open a browser
 * and scroll. Someone who wants to ask a question should not have to know where the answer lives.
 *
 * It opens the landing page's #contact section in the app's own browser, the same way the developer
 * console opens, so the session and the conversation stay where they were.
 *
 * Its own folder, as every feature in this app has: a change here cannot reach into another.
 */
object ContactUs {

    /**
     * The contact section of the landing page.
     *
     * The fragment is the point: without it the browser opens the top of the page and the person
     * lands on a headline about the product instead of the address they asked for.
     */
    const val URL: String = "https://sankalp.indoworkspace.in/#contact"

    /** The label on the menu row, and in the browser's title bar while it loads. */
    const val TITLE: String = "Contact us"

    /** The inbox a question goes to. */
    const val EMAIL: String = "contactsankalp@indoworkspace.in"

    /** The handle, and the address it opens. */
    const val HANDLE: String = "@ai__sankalp"
    const val INSTAGRAM_URL: String = "https://www.instagram.com/ai__sankalp"
}
