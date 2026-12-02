# Other kinds of hosting

The installer is made for a plain Ubuntu or Debian server, and that is the path this guide has been tested on. The site also runs anywhere that can build the included `Dockerfile` and keep one folder between restarts. These hosts have not been tried end to end, so treat the notes as a starting point:

- Mount a persistent volume at `/data`. Without it, everything is lost on every restart.
- The app listens on the port in the `PORT` variable (8787 if unset).
- The setup code appears in the app's log, in a line starting with `[setup]`. You can also choose it yourself with a `SETUP_CODE` variable.
- Railway mounts volumes for the root user, so it needs the variable `RAILWAY_RUN_UID=0`. Railway and Render block normal email ports on their smaller plans: connect email through Brevo or Resend, which are not affected.
- To recover the owner login without a command line, start the app once with the variable `RESET_OWNER=1` and read the link in the log.
