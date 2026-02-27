# Fastbreak AI Coding Challenge

Contributor: montgomerycodepro@gmail.com (Justin Montgomery)

Hello to whoever is reading this. Thank you for a coding interview that mimics real work!

# Context and Constraints 

Most of the tech stack was chosen for us. Next is opinionated about their file structure so most of that work about how to structure is already decided. What I did not was read some docs about Supabase and look at some of the quick start guides specifically for Google Sign in. I had heard of Supabase but never implemented a system with it yet, same thing for Vercel. 

Some of the constraints from the document shared were:
- Generic helper to handle action calling. Creating a standard format.
- Responsive UI for the table to show events.
- Need to handle venues tied to an event.
- Shadcn UI components throughout.
- Use react-form-hook library.
- Search by event name and filter by sport type(refetch from DB to do that).
- Loading states, error handling, and toast notifications
- Strict TS enforcement. 

About half way through the project I placed these constraints into an AGENTS.md file to enforce their consistency and not need to reference specific sections of the challenge documents. 

# Phase 1: Make it work

## Setup and Deployment 

I built a CI / CD pipeline very early on for this challenge. I wanted to increase my velocity the time spent building and debugging the workflows would be worth it so I could would not have to stop and context switch to run the vercel deployments manually. 

After pushing something basic up to get it working I went back and refactored the pipeline. Adding a gate in to only deploy to Vercel if the first CI passes and removing a duplicate build in the deploy workflow since the Vercel workers themselves build the project anyway. I did not want to spend anymore time on this so I moved on.

## Auth flow 

I wanted to use the Google Sign In as soon as I saw it was an allowed option. I tend to lean towards SSO instead of a email/password login. From a product perspective I find it better UX since everthing now a days has a different account and password to remember one less of those is always a positive in my book. The Google Sign In is another dependency where email and password is already baked into Supabase and you have to wire it up. 



## Thought Process

### First Thoughts 

Since most of the tech stack and its high level architecture is chosen for us after reading the requirements there are a couple of decisions that I want to get sorted before starting any programming work.

I always start with the data model if there is anything there from the description there are two immeditate things that I would want to iron out.

Two main questions to answer:
+ Should I keep track of who logs in as well? Even though we have an auth.users table from Supabase
+ How should I model the relationship between events and venues?

#### Should I keep track of who is authenticated product side? 
Yes I should keep track this will make sure every authenticated users gets an app specific profiles allowing us for a place to hold product specific user information such as permissions, soft deletion flag, notification preferences, etc.  

Provided a backfill mechanism in the script to handle existing entries in the auth.users table if there was any.

Main Pro:
+ Every authed user gets an entry that can be extended later on for app specific pieces of data.

Main Con:
+ Hidden link and trigger based sync adds maintenance complexity over time.


#### How should I model the realtionship between events and venues?
First thought was to try and just make venues a JSONB array due to the time constraint but I ended up deciding I should map it out properly in Postgres. I'll go into more detail about what I did in that section. High level overview is we will have 3 different tables. '''events''' and '''venues''' are your domain tables and '''event_venues''' is your mapping table. Doing this we will only have one entry for different events and venues but they can be tied to multiple different events and venues

Main Pro:
+ Correctly models the event and venue relationship that we want where there are plural 'venues' attached to an event. 

Main Con:
+ Hydration of event with their venues and multi writes (create venue then insert into event_venues)

### Authentication Thoughts

For auth, there were two product and architecture decisions I wanted to settle before building.

Questions to answer:
+ Should authentication be client-side Google sign-in or a server-led redirect flow?
+ Should login start with Google SSO or email/password?

#### Should authentication be client-side Google sign-in or a server-led redirect flow?
I chose client-side Google sign-in to keep users on the page and reduce redirect friction during onboarding.

Main Pro:
+ Smoother in-page sign-in experience with faster perceived login flow.

Main Con:
+ More frontend lifecycle complexity (script timing and re-render edge cases see bugfix/auth PR).

#### Should login start with Google SSO or email/password?
I chose Google SSO first to reduce account friction and speed up first successful sign-in.

Main Pro:
+ One less account/password for users to manage, plus a cleaner path to future "attend event and add to calendar" flows.

Main Con:
+ Users without a Google account cannot sign in until additional auth providers are added.
