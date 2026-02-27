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

After pushing something basic up to get it working I went back and refactored the pipeline. 
The main pieces of the CI workflow called 'verify' was the eslint static analysis tool pin the pnpm version and node versions, install deps with frozen lockfile, and then build.

Adding a gate in to only deploy to Vercel if the first CI passes and removing a duplicate build in the 'deploy' workflow since the Vercel workers themselves build the project anyway. I did not want to spend anymore time on this so I moved on.

## Auth flow 
I wanted to use the Google Sign In as soon as I saw it was an allowed option. I tend to lean towards SSO instead of a email/password login. From a product perspective I find it better UX since everthing now a days has a different account and password to remember one less of those is always a positive in my book. The Google Sign In is another dependency where email and password is already baked into Supabase and you just have to wire it up. Later in the project I refactored auth to standardize both sign-in and sign-out through server actions so auth followed the same server-side contract as the rest of the app. Reason for this being keeping things consistent with the action approach.

Another tradeoff is the person reviewing this might not have a Gmail account! The email/password combo for the application will make a lot of sense then. Another decision for the Google Sign In this being an event management app. There would be an easy integration down the line to mark that you are attending an event and add it to your Google calendar.

Final key piece here also pertains to the data model. I decided to store an app specific table that maps the auth.users row entries to a profiles row. The idea behind this being that when we want to add app specific values later (roles,preferences,soft-delete flags) we had a separation of the concerns. Would make my ownership joins easier down the line.  Some of the tradeoffs being the data could get out of sync which I tried to mitiage that with a trigger on the auth.users insert. By adding that trigger to solve for data drift which to me is a bigger problem then the added complexity of maintaining that trigger and the added RLS policies we have to manage as well. 

### RLS Policies
 - profiles:
      - Authenticated users can read only their own profile row.
      - Enforces least privelage.
      - Keeps user data private by default.

## Dashboard MVP
Normally when I'm developing a UI I trade DRY and reusable code for duplication so I don't get bogged down in abstractions and I can see what works for the core user experience. With the auth flow working I built the responsive UI screens. I went with two different views based on screen size so for desktop views we have a regular table with rows everything spread out and all info pertaining to an event within the same row. On the table and mobile screens a table doesn't make sense anymore so we just go with a card view and place as many cards as we can per grid row.

I wired in the toast notifications at this step with placeholder messages and dummy triggers without any real actions hooked up yet, keeping the default placement and only theming the icons. I placed the duplicated skeleton code here as well because I just was trying to see something working end to end before going back to clean it up.

Post login I route to /dashboard and fully removed the / page, seemed to make more sense here and would open up the possibility of a *real* home page down the line, think news or upcoming promoted events in the area.

## Data Model
For the domain tables of events and venues at first I tried to keep it the fields pretty simple. I think events was nailed from the start since most of that was driven from the original requirements. venues at its inception was very basic, I wasn't trying to complicate the data fields so I went with just an id that was autogenerated on insert, name, address, and a created_at with a default timestamp. '''event_venues''' was a mapping table, this was how I handled the multiple venues per event requirement.

RLS was there to enforce ownership at the DB layer: auth users could browse event/venue data, but only even owners could update/delete their own events and manage the linkage between an venue and an event preventing unauthorzied changes if the client side checks were to fail.

This was the best way I could think of to implement this and would give us more extendability in the future but we were going to have more complex queries upfront. I wasn't sure how to handle transaction bounds coming into this with Supabase, I assumed they had some ORM like piece where you could start and stop it but that turned out to be untrue and I had to use DB RPCs to keep everything in sync which was more complex than I was anticipating. I was choosing data correctness and scalability over simplicity. Looking back however for the coding challenge and this phase I probably should have done the easier way to get to a full working state faster and then included this in the hardening phase.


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


#### Should login start with Google SSO or email/password?
I chose Google SSO first to reduce account friction and speed up first successful sign-in.

Main Pro:
+ One less account/password for users to manage, plus a cleaner path to future "attend event and add to calendar" flows.

Main Con:
+ Users without a Google account cannot sign in until additional auth providers are added.
