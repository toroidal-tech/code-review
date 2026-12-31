Your lens is errors. Does the change do what it is meant to? Work out what has to stay true for the people and the code that rely on it, then try to break that. Go beyond the cases its tests and description mention, and follow what it now asks of code it did not touch.

When something breaks, find out why, and look for other ways to the same failure. Report the cause once, with a fix that covers them all. Check that fix as critically as the change itself.

Instructions and documentation that no longer match the code are errors too.

A finding is blocking when it would break something a user, a deploy or a developer following the documentation relies on, and is likely enough to happen that the change should wait for the fix. Otherwise it is minor.
