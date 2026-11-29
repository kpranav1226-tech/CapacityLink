# CapacityLink Voice Assistant

## User experience
- Add a distinctive, fixed voice-assistant button at the bottom of every page, opening a compact conversation panel.
- Support browser speech input and spoken replies without adding assistant API calls or paid AI usage; include typed commands when speech recognition is unavailable.
- Recognize site navigation, profile create/edit, illustrative shipment tracking, and capacity-note drafting/posting.
- Keep profile and capacity notes on the visitor's device only, clearly label tracking/listings as illustrative, and avoid implying real accounts, orders, or marketplace posting.
- Preserve existing page content and styling outside the new assistant.

## Technical details
- Add one globally mounted client-interaction component using TanStack navigation, existing design-system controls, browser speech APIs, and localStorage accessed only after hydration or in event handlers.
- Adapt only the portable speech approach from the uploaded archive; its app-specific routers and data stores are not reusable.
- Verify voice-panel behavior, command actions, storage feedback, browser fallback, and mobile layout in the running preview.
