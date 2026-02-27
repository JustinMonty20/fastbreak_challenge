# Fastbreak AI Coding Challenge

Contributor: montgomerycodepro@gmail.com (Justin Montgomery)

Hello to whoever is reading this. Thank you for a coding interview that mimics real work!

# Context and Constraints 

Most of the tech stack was chosen for us. Next is opinionated about their file structure so most of that work about how to structure a UI is already decided. What I did next was read some docs about Supabase and look at some of the quick start guides specifically for Google Sign-In. I had heard of Supabase but never implemented a system with it yet, same thing for Vercel. 

Some of the constraints from the document shared were:
- Generic helper to handle action calling. Creating a standard format.
- Responsive UI for the table to show events.
- Need to handle venues tied to an event.
- Shadcn UI components throughout.
- Use react-hook-form library.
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

I decided to store an app specific table that maps the auth.users row entries to a profiles row. The idea behind this being that when we want to add app specific values later (roles,preferences,soft-delete flags) we had a separation of the concerns. Would make my ownership joins easier down the line.  Some of the tradeoffs being the data could get out of sync which I tried to mitigate with a trigger on the auth.users insert. By adding that trigger to solve for data drift which to me is a bigger problem than the added complexity of maintaining that trigger and the added RLS policies we have to manage as well. 

RLS at this stage was just to make sure that users other than the authed user couldn't read anyone else's profile.

I wanted to use the Google Sign In as soon as I saw it was an allowed option. I tend to lean towards SSO instead of a email/password login. From a product perspective I find it better UX since everything nowadays has a different account and password to remember one less of those is always a positive in my book. The Google Sign In is another dependency where email and password is already baked into Supabase and you just have to wire it up. Later in the project I refactored auth to standardize both sign-in and sign-out through server actions so auth followed the same server-side contract as the rest of the app. Reason for this being keeping things consistent with the action approach.

Another tradeoff is the person reviewing this might not have a Gmail account! The email/password combo for the application will make a lot of sense then. Another decision for the Google Sign In this being an event management app. There would be an easy integration down the line to mark that you are attending an event and add it to your Google calendar.


## Dashboard MVP
Normally when I'm developing a UI I trade DRY and reusable code for duplication so I don't get bogged down in abstractions and I can see what works for the core user experience. With the auth flow working I built the responsive UI screens. I went with two different views based on screen size so for desktop views we have a regular table with rows everything spread out and all info pertaining to an event within the same row. On the table and mobile screens a table doesn't make sense anymore so we just go with a card view and place as many cards as we can per grid row.

I wired in the toast notifications at this step with placeholder messages and dummy triggers without any real actions hooked up yet, keeping the default placement and only theming the icons. I placed the duplicated skeleton code here as well because I just was trying to see something working end to end before going back to clean it up.

Post login I route to /dashboard and fully removed the / page, seemed to make more sense here and would open up the possibility of a *real* home page down the line, think news or upcoming promoted events in the area.

## Data Model
For the domain tables of events and venues at first I tried to keep it the fields pretty simple. I think events was nailed from the start since most of that was driven from the original requirements. venues at its inception was very basic, I wasn't trying to complicate the data fields so I went with just an id that was autogenerated on insert, name, address, and a created_at with a default timestamp. event_venues was a mapping table, this was how I handled the multiple venues per event requirement.

RLS was there to enforce ownership at the DB layer: auth users could browse event/venue data, but only event owners could update/delete their own events and manage the linkage between a venue and an event preventing unauthorized changes if the client side checks were to fail.

This was the best way I could think of to implement this and would give us more extendability in the future but we were going to have more complex queries upfront. Supabase doesn't support multi-table transactions from server actions directly, so I used database RPCs to keep writes atomic across events and venues — choosing data correctness over simplicity. Looking back, for this phase I probably should have shipped the simpler path first and saved this for hardening.

## Wire it up
This was all pretty straightforward with the original constraints that were on the document. We have a helper function `withActionHandler` that standardized the success and error payloads of action state made it easier to reuse and debug. It was a little more complexity upfront but overall worth it.

Typed zod schemas connected to both the actions and the forms. We are always going to have to keep them in sync which is a con but it catches the input errors early and were shared across everything. Ran into a slight issue with zod v4 and zod v3 existing at the same time together and causing lots of type error and warnings but that was resolved after some Google searches.

I also wired dashboard search/filter and mutations to be server-driven with path revalidation, so the UI
always reflects the latest database state instead of relying on stale client-side state.

# Phase 2 (Hardening)
I stopped optimizing for speed here took a break came back and had some different ideas about what I could do with venues to ensure that the data model fully made sense.

## Events refactor
I had a slight refactor here. I had start_at and end_at dates in the first phase of development but they were being zeroed out so an event was taking up  a whole day even if the event carried over from the day before and was over at midday. Seemed inefficient for event scheduling so I ended up refactoring the UI to allow a time that was not just zeroed out to midnight.

## Venue refactor
I pivoted from the old venues model including the one line field for the entire address and broke it up into what you would usually see when you are checking out for shipping.      

I decided that the venues after creation would be immutable. The venues themselves won't change much. You can't just pick up a soccer complex of BoA stadium and move it to a new address (Sometimes does happen but not frequently). I decided to accept the orphaned rows when you remove a venue from an event since venues are physical places that rarely disappear, the risk is low in practice, and the benefit is that future events can link to them without adding a whole new row. 

I added venue identity normalization (trim/case/format standardization) plus dedupe checks so
the same venue isn't duplicated just because of spacing, casing, or postal/address formatting
differences.

One thing I had not accounted for was typos. If a venue has an error they would unlink from the event and add another one not the greatest UX but for the data consistency I think it is worth it.

The migrations from recreate_venues and update_event in the middle of the /supabase/migrations dir were added at this step. 

## Business rule constraints and error handling
I had lots of FE checks and Server Actions checks for the individual fields but I did not have DB level constraints to prevent duplicate events, duplicate venues, or scheduling conflicts with events going on at different days and times. DB level constraints for this business logic protects data even if UI/server code is bypassed. Consistent across all paths if there is another service to call this in the future. Some of the cons are that we are now tightly coupled to the DB implementation probably negated in this scenario if whole stack and teams(s) are Supabase. It can lead to perf bottleneck on writes but for this demo we are fine and migrations in the future will be more complicated (migrations are always complicated). 

I also hardened the error contract by mapping DB business-rule codes (P2001-P2005) to typed server-
action errors, which kept UI error handling consistent and predictable..