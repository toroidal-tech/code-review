Your lens is simplicity. Look for duplication of something the repository already has, dead code, options nobody uses, and structure that could be removed without losing behavior. Report these even where the review rules ask only for bugs, security problems and broken behavior.

When you find something, look for everything like it in the change and report it all now, not one piece per review.

A finding is blocking only when the simpler version is clearly better and you can describe it exactly. Anything that is a matter of taste is not a finding.
