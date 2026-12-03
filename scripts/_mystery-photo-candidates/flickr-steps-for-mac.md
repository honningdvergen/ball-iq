Run the Flickr photo search for the Mystery Player photos from this Mac, one squad at a time (Manchester United first). It only searches Flickr's API for text records; it downloads no images and changes nothing the app ships.

Rules for this task:
- Work only on the branch `claude/mystery-photo-candidates`. Do not commit to `main`, do not push `main`, do not merge anything.
- Use a separate worktree, as below, so other sessions' work in the main checkout is not touched.
- The Flickr key lives only in the shell as FLICKR_API_KEY. Never write it into a file, a commit, a log or the chat. The script logs every request with the key removed; check that before committing (step 4).
- Commit only the two paths named below. No `git add -A`.

Steps, from the Ball IQ repository folder:

1. Make a separate worktree of the branch:
   git fetch origin claude/mystery-photo-candidates
   git worktree add --detach ../ball-iq-flickr origin/claude/mystery-photo-candidates
   cd ../ball-iq-flickr

2. Dry run (sends nothing; should list 16 United players and say "key set"):
   FLICKR_API_KEY=<Alex's key> node scripts/mystery-photo-flickr.mjs squad manutd --check

3. The real run (up to 32 searches, 1.5 seconds apart, under a minute):
   FLICKR_API_KEY=<Alex's key> node scripts/mystery-photo-flickr.mjs squad manutd
   If it stops on a refusal or an error, wait and run the same command again; it skips players it already searched.

4. Check the key is not in the log (this must print 0):
   grep -c "<Alex's key>" scripts/_mystery-photo-candidates/requests.log

5. Commit and push to the branch (not main):
   git add scripts/_mystery-photo-candidates/flickr scripts/_mystery-photo-candidates/requests.log
   git commit -m "Mystery photo candidates: Flickr searches for Manchester United, run from the Mac"
   git push origin HEAD:claude/mystery-photo-candidates
   If the push is rejected because the branch moved, run
   git pull --rebase origin claude/mystery-photo-candidates
   and push again the same way.

6. Clean up the worktree:
   cd -
   git worktree remove ../ball-iq-flickr

7. Report back the last line the script printed ("done: N requests sent …") and the commit hash you pushed. The cloud session then measures the faces and builds the page.
