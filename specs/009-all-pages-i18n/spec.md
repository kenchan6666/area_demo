# Feature Specification: Portal-Wide Internationalization Coverage

**Feature Branch**: `009-all-pages-i18n`  
**Created**: 2026-04-03  
**Status**: Draft  
**Input**: User description: "i18n for all pages and components -> zh-hk, en , zh-cn"

## Feature Context

- **Product Stream**: renovation-portal
- **Delivery Mode**: frontend-first-exception
- **Contract Source**: both

## Clarifications

The specification applies the portal's existing language policy as the default business rule: all user-selectable, non-legal interface content supports zh-HK, en, and zh-CN, while legally sensitive copy remains fixed to zh-HK.

### Session 2026-04-03

- Q: How should missing non-legal translation keys behave at runtime? → A: Option B (fall back to zh-HK and log each fallback as a localization defect for triage).
- Q: What exact surface area does "all pages and components" cover for this feature? → A: Option C (all owner-facing routed pages plus shared reusable components used in owner workflows; non-owner role portals are excluded).
- Q: What translation quality policy should be required before release? → A: Option A (human-reviewed translations are mandatory for release; machine-generated drafts may be used only before review).
- Q: How should language selector labels be displayed across locales? → A: Option B (use fixed locale-invariant labels: 繁, EN, 简).
- Q: How should compliance-sensitive zh-HK-only copy be governed across teams? → A: Option B (maintain one centralized, versioned compliance-sensitive copy inventory used by all owner-facing pages and components).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Switch Portal Language Across All Screens (Priority: P1)

As a property owner, I want to change my preferred language once and see every page and reusable interface component update consistently so that I can use the full portal in zh-HK, English, or zh-CN without mixing languages.

**Why this priority**: Language switching is the core user outcome. If this story works, the feature already delivers clear value across the portal shell and all feature pages.

**Independent Test**: Set the language preference to each supported locale and verify the navigation, page titles, section headings, buttons, status labels, helper text, empty states, and reusable cards update consistently on every page without requiring a new session.

**Acceptance Scenarios**:

1. **Given** a signed-in owner is using the portal in the default language, **When** the owner selects English, **Then** all non-legal page and component text updates to English on the next render across the current screen and subsequent screens.
2. **Given** a signed-in owner is using the portal in English, **When** the owner navigates through dashboard, budget, progress, contract, acceptance, payment, evidence, and profile surfaces, **Then** the interface remains in English with no fallback to another language unless content is explicitly designated as legal copy.
3. **Given** a signed-in owner selects zh-CN, **When** the owner opens shared shell components such as navigation, footer, dialogs, banners, cards, and form controls, **Then** those components display zh-CN labels and supporting text consistently.

---

### User Story 2 - Receive Complete Localized Guidance During Tasks (Priority: P2)

As a property owner, I want workflow text, validation states, empty states, alerts, and status messages to appear in my selected language so that I can complete renovation tasks confidently without needing to interpret untranslated fragments.

**Why this priority**: Translating only navigation is insufficient. Task completion depends on page-level instructions, field labels, warnings, and state messages being localized end to end.

**Independent Test**: Open representative pages and components in each supported locale and verify that form labels, validation messages, summaries, table states, warning banners, filters, and success/error notices are fully localized during normal, empty, and error conditions.

**Acceptance Scenarios**:

1. **Given** a user opens a page with forms or filters, **When** the page loads in any supported language, **Then** labels, placeholders, button text, and helper text appear in that selected language.
2. **Given** a user triggers a validation or warning state, **When** the message is shown, **Then** the message appears in the selected language and remains understandable without mixed-language fragments.
3. **Given** a page shows empty, loading, or error states, **When** the state is rendered, **Then** the explanatory text and recovery actions appear in the selected language.

---

### User Story 3 - Preserve Regulatory Language Rules While Localizing the Portal (Priority: P3)

As a property owner, I want the portal to keep legally sensitive copy aligned with Hong Kong requirements while still translating ordinary interface content so that I can use the system in my language without losing compliance-critical wording.

**Why this priority**: The portal already has legal and compliance obligations. The localization rollout must expand user accessibility without creating legal inconsistency.

**Independent Test**: Review pages containing both general interface text and legal/compliance copy, change the language setting, and verify that non-legal content follows the selected language while designated legal copy remains in zh-HK.

**Acceptance Scenarios**:

1. **Given** a page contains both general UI text and legal or compliance copy, **When** the user switches to English or zh-CN, **Then** non-legal content changes to the selected language and legal/compliance copy remains in zh-HK.
2. **Given** a user changes the portal language and refreshes the browser or returns later, **When** the portal is reopened, **Then** the last selected language is preserved for all non-legal content.
3. **Given** a new or unsupported preference is absent or invalid, **When** the portal determines which language to display, **Then** the interface defaults to zh-HK.

### Edge Cases

- What happens when a page receives content from shared fixtures, mock data, or derived status labels that were previously authored only in Chinese? The portal must show the selected language rather than exposing untranslated source text.
- What happens when a reusable component is opened from multiple pages, such as dialogs, drawers, tooltips, or banners? The component must render in the active language regardless of where it is launched.
- What happens when a user changes language while staying on the same page? All visible non-legal content should update on the next render without requiring manual refresh or route reset.
- What happens when a translation is unavailable for a newly introduced non-legal text string? The release should block that gap from shipping as production-ready localization coverage for that surface.
- What happens when legal or regulatory language appears inside a mostly localized screen? That legal language must remain in zh-HK and be clearly distinguishable from translatable UI content.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The portal MUST support three display languages for all non-legal user interface surfaces: zh-HK, en, and zh-CN.
- **FR-002**: The portal MUST default to zh-HK whenever a user has no saved language preference or the saved preference is invalid.
- **FR-003**: Signed-in owners MUST be able to choose their preferred display language from an account or settings surface and apply it across the portal.
- **FR-004**: The selected language MUST persist across refresh, sign-in return, and route changes until the user chooses a different supported language.
- **FR-005**: The portal MUST apply the selected language consistently across shared shell surfaces, including top navigation, side navigation, footer, page titles, section labels, action buttons, and common status text.
- **FR-006**: The portal MUST apply the selected language consistently across all feature pages and their reusable components, including cards, forms, filters, tables, tabs, modals, drawers, banners, tooltips, alerts, and empty states.
- **FR-007**: The portal MUST localize task-supporting text, including helper copy, field guidance, validation messages, confirmations, warnings, success messages, and recoverable error messages, for each supported language.
- **FR-008**: Pages and components MUST not display mixed-language fragments within the same non-legal user flow unless the user intentionally changes language during that session.
- **FR-009**: Text originating from shared fixtures, seeded content, or derived display labels that is presented as non-legal UI content MUST be available in all three supported languages.
- **FR-010**: Any newly introduced page, component, or reusable UI state within the portal scope MUST include complete non-legal localization coverage before it is considered release-ready.
- **FR-011**: Legal, contractual, or regulatory copy that is designated by product policy as compliance-sensitive MUST remain displayed in zh-HK regardless of the user's selected language.
- **FR-012**: The portal MUST clearly separate compliance-sensitive copy from ordinary translatable UI content so that users can understand which content follows language selection and which does not.
- **FR-013**: Language selection MUST be applied consistently on desktop and mobile layouts for the same page or component.
- **FR-014**: Language switching MUST preserve the user's current workflow context, including the current page and visible task state, rather than forcing the user back to a default landing page.
- **FR-015**: The portal MUST provide complete localized coverage for primary owner-facing pages already defined in the portal scope, including dashboard, budget and quotation, progress tracking, contract management, acceptance center, payments, evidence, and profile-related surfaces.
- **FR-016**: If a non-legal translation key is missing for the selected language, the portal MUST fall back to zh-HK for that key and record the event as a localization defect signal for triage.
- **FR-017**: This feature scope MUST include all owner-facing routed pages and all shared reusable components used by owner workflows, and MUST exclude non-owner role portals (for example, admin-, contractor-, or lawyer-only portals).
- **FR-018**: User-visible non-legal translations MUST pass human review before release; machine-generated translation drafts MAY be used during authoring but MUST NOT be the final unreviewed production copy.
- **FR-019**: The language selector MUST display locale-invariant short labels (繁, EN, 简) consistently across all locales.
- **FR-020**: Compliance-sensitive zh-HK-only copy MUST be managed through a single centralized, versioned inventory shared across owner-facing pages and reusable components.

### Key Entities *(include if feature involves data)*

- **Language Preference**: The owner's selected display language for non-legal portal content. Determines which user-facing text variant is shown across pages and components.
- **Localized UI Surface**: Any page, component, or UI state that exposes user-facing non-legal text, including normal, empty, loading, warning, validation, success, and error states.
- **Compliance-Sensitive Copy**: Legal, contractual, or regulatory wording that must remain in zh-HK regardless of the selected display language.
- **Supported Language Set**: The approved list of owner-selectable portal languages: zh-HK, en, and zh-CN.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of primary owner-facing portal pages can be viewed in zh-HK, en, and zh-CN with complete non-legal interface coverage during normal task completion flows.
- **SC-002**: 100% of shared reusable components render their visible non-legal text in the selected language wherever they are used across the portal.
- **SC-003**: In localization verification across supported languages, at least 95% of representative page journeys complete without any mixed-language non-legal text appearing to the user.
- **SC-004**: 100% of new sessions without a stored preference default to zh-HK, and 100% of valid user-selected language changes remain in effect after browser refresh.
- **SC-005**: 100% of designated compliance-sensitive copy remains in zh-HK across all supported user-selected languages.
- **SC-006**: Users can switch language and continue the current task from the same page within 5 seconds without being redirected to another workflow entry point.
- **SC-007**: Pre-release coverage review finds 0 untranslated non-legal strings on the dashboard, budget, progress, contract, acceptance, payments, evidence, and profile surfaces before rollout approval.
- **SC-008**: In localization verification, 100% of simulated missing non-legal keys render zh-HK fallback text instead of blank, tokenized, or broken UI output.
- **SC-009**: 100% of user-visible non-legal strings included in the release have documented human-review approval in the localization sign-off checklist.
- **SC-010**: In language-switcher tests, 100% of rendered selector labels use locale-invariant values (繁, EN, 简) regardless of currently selected locale.
- **SC-011**: 100% of compliance-sensitive strings displayed in owner-facing pages and shared components are traceable to the centralized versioned inventory during release audit.

### Assumptions

- The portal's existing language policy remains in force: zh-HK is the default, and legal or compliance-sensitive copy is not translated for this feature.
- The scope is limited to owner-facing portal pages and reusable components currently defined in the renovation portal stream; backend-generated legal documents and external third-party content are out of scope unless shown as portal UI text.
- The scope includes all owner-facing routed pages and shared reusable components used by owner workflows, and excludes non-owner role portals for this feature release.
- Compliance-sensitive zh-HK-only strings are maintained in a centralized, versioned inventory that is shared by all owner-facing portal surfaces in this scope.
- Locale selection is exposed through an existing or planned account/settings experience rather than a one-off control on every individual page.
- Primary rollout quality is measured on pages and components already in active portal scope; future surfaces must follow the same localization rule before release.
