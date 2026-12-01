# Semester Project Part 2: Iteration 1

John Pan
COMS E6901 — Design for Generative AI: The Humor Project
Prof. Lydia Chilton

## Semester Project Iteration 1: Build and review your first version

I continued working on The LOL Report, the Humor Project’s study analytics application. The user persona is a humor-study analyst or research administrator who reviews participant responses and produces feedback for the developers. This user needs to determine whether a study contains enough meaningful activity to interpret its results and should be able to distinguish an inactive study from a report-loading problem.

For the first working version, I added a study-readiness card below the Latest Study button. The card displays the selected study’s caption count, navigation-event count, vote count, and participant count. It provides clear messages for studies with recorded participation and for studies that contain captions but have not received participant activity. When the newest study is inactive, the dashboard also links to the latest study with recorded activity. I added the same explanation to the new study report, including the latest recorded activity time when available.

I also made several visual improvements. The Latest Study button is now thinner and more compact instead of occupying a large full-width area. The More reports control now says “More reports” when closed and “Hide reports” when open. Its triangle points down when closed and up when open, making the control’s state easier to understand. I captured screenshots of the original and updated interfaces to document the problems and the changes. I also added a database security-hardening migration that enables row-level security and removes anonymous access from the study analytics tables while preserving authenticated superadmin access. The production build passed successfully.

During the PM review, Joon said that the feature was useful but too simple and felt more like an addition of details than a sufficiently impactful improvement. He recommended conducting a survey to understand how people experience the LOL Report and to identify broader usability problems. He also suggested deploying the application so participants can try the current version and submit feedback more easily. This feedback showed me that I should not continue expanding the readiness card based only on my own observations.

For the next iteration, I will deploy the application securely and recruit a small group of testers. Participants will complete a focused task, such as opening the latest study and deciding whether it is ready for analysis, and then answer questions about the clarity of the status message, usefulness of the activity counts, ease of finding an active study, and missing capabilities. I will record the common pain points and compare the responses to identify patterns. I will then use

those findings, together with additional feedback from researchers and administrators, to choose a more substantial and user-targeted improvement for the next iteration.
