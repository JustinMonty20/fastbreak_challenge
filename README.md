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

This was the best way I could think of to implement this and would give us more extendability in the future but we were going to have more complex queries upfront. I wasn't sure how to handle transaction bounds coming into this with Supabase, I assumed they had some ORM like piece where you could start and stop it but that turned out to be untrue and I used 20260226000001_create_event_write_rpcs.sql to keep everything in sync which was more complex than I was anticipating. I was choosing data correctness and scalability over simplicity. Looking back however for the coding challenge and this phase I probably should have done the easier way to get to a full working state faster and then included the data correctness in the hardening phase.

## Wire it up
This was all pretty straight forward with the original constrains that were on the document. We have a helper functon withActionHandler that standardized the success and error payloads of action state made it easier to reuse and debug. It was a little more complexity upfront but overall worth it.

Typed zod schemas connected to both the actions and the forms. We are always going to have to keep them in sync which is a con but it catches the input errors early and were shared across everything. Ran into a slight issue with the zond v4 and zond v3 existing at the same time together and causing lots of type error and warnings but that was resolved after some google searches.

I also wired dashboard search/filter and mutations to be server-driven with path revalidation, so the UI
always reflects the latest database state instead of relying on stale client-side state.

# Phase 2 (Hardening)

Here is where I piovted from venues and decided that venues would be immutable. Venues won't really change that much it should be pretty rare but there will always be new venues to add and new events to link existing venues to. After the wiring up phase I decided to pivot and allow orphaned rows for venues after they were removed from events because I'm sure in the future another event would use that venue and we could just connect it within the join table.