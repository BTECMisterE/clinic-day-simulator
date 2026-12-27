# Invite emails

`invite.gs` emails a new teacher or co-teacher a link to the app (co-teachers also get the class code). The website
stays static: the script runs in Google Apps Script, is free, and sends from the account that deploys it
(100 emails a day for a Gmail account).

## Set up (once)

1. Signed in to the Google account the emails should come from, open https://script.google.com and click **New project**.
2. Delete what is in the editor, paste all of `invite.gs`, and save.
3. Choose **authorize** in the function list at the top and click **Run**. Allow the permissions. Google warns that the
   app is unverified because it is your own script: click **Advanced**, then **Go to (project name)**.
4. Click **Deploy > New deployment**, choose the type **Web app**, set **Execute as: Me** and
   **Who has access: Anyone**, and click **Deploy**.
5. Copy the web app URL into `window.INVITE_URL` in `firebase/config.js`.

While `INVITE_URL` is empty the app sends nothing and says nothing about email.

To turn it off later: **Deploy > Manage deployments > Archive**. After changing the script, edit the existing
deployment and choose **New version**, so the URL stays the same.

## Security

"Anyone" means anyone can reach the URL, not that anyone can send. See the comment at the top of `invite.gs`.
The script asks only to send email and to read web pages. It cannot read the account's inbox. Junk requests
cannot send mail, though a flood of them could use up the script's daily allowance and pause invites.

Test: `node mail/invite.test.js`.
