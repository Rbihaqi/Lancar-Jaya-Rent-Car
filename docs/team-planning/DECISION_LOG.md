
# Decision Log
## Lancar Jaya Rent Car

### 1. Purpose

This document records important business, product, technical,
and project management decisions related to the Lancar Jaya
Rent Car project.

It serves as a central reference for understanding the decisions
that shaped the project's requirements, application behavior,
technical implementation, and scope.

The records are based on the available project documentation,
source code, and supporting materials.

### 2. Decision Status

| Status | Description |
|---|---|
| Documented | The decision is recorded in the available project materials. |
| Verification Required | The decision is documented, but its implementation or operational validity requires further verification. |
| Open | The matter has not been fully resolved or specified. |

A documented decision does not automatically indicate that
the feature has passed testing or is ready for production use.

### 3. Business and Product Decisions

| ID | Topic | Documented Decision | Status |
|---|---|---|---|
| DEC-001 | Customer access | Customers can browse vehicles and submit rental requests without creating an application account. | Documented |
| DEC-002 | Customer identification | WhatsApp is used as the customer's contact reference. | Documented |
| DEC-003 | Identity verification | KTP and SIM A are checked during vehicle pickup. Their identification numbers are not stored by the application. | Documented |
| DEC-004 | Rental duration | Rental duration ranges from 1 to 14 days, with each rental day calculated as a 24-hour period from pickup. | Documented |
| DEC-005 | Booking window | Pickup can be scheduled from the following day up to 30 days in advance. | Documented |
| DEC-006 | Vehicle availability | A vehicle cannot be assigned to overlapping rental periods. | Documented |
| DEC-007 | Driver capacity | A maximum of two with-driver rentals may operate concurrently. | Documented |
| DEC-008 | Vehicle C08 | Toyota Hiace Commuter (C08) is available only with a driver. | Documented |
| DEC-009 | Long-rental discount | Rentals of at least seven days are eligible for a 10% discount. | Documented |
| DEC-010 | Loyalty program | Customers completing five rentals become eligible for a 15% voucher. | Documented |
| DEC-011 | Discount selection | Eligible discounts are not stacked. The higher eligible discount is selected automatically. | Documented |
| DEC-012 | Discount calculation | Discounts apply to the vehicle rental subtotal and exclude add-on charges. | Documented |
| DEC-013 | Loyalty qualification | Only rentals with Completed status count toward loyalty eligibility. | Documented |
| DEC-014 | Late-return penalty | The late-return penalty is 10% of the daily vehicle rental price per hour, with a full daily rental charge after four hours. | Documented |
| DEC-015 | Extra driver hours | Extra driver hours are treated separately from late-return penalties. | Documented |
| DEC-016 | Driver preference | Customers may specify a preferred driver gender but cannot select a specific driver's identity, name, or photograph. | Documented |
| DEC-017 | Driver assignment | The Admin or company is responsible for assigning the actual driver. | Documented |
| DEC-018 | Driver fallback | If a female driver is unavailable, the documented rule provides for a male driver fallback. If no male driver is available either, company confirmation is required. | Documented |
| DEC-019 | Rental reviews | Reviews are available only for completed rentals, with one review allowed per rental. | Documented |
| DEC-020 | Rental status | The documented rental workflow includes Pending, Confirmed, On Rent, Completed, and Cancelled statuses, subject to the applicable Admin process. | Documented |

### 4. Add-on and Pricing Decisions

The project records the following add-on prices:

| Add-on | Recorded Price | Billing Basis |
|---|---:|---|
| Driver | Rp200,000 | Per day |
| Child car seat | Rp50,000 | Not fully specified |
| Cikarang delivery | Rp75,000 | Not fully specified |
| Extra driver hour | Rp30,000 | Trigger and billing conditions require clarification |

The driver add-on is documented at a daily rate.

The billing basis for the child car seat and Cikarang delivery
has not been fully established in the available requirements.
These items are excluded from automated quote calculations
in the documented backend approach until their billing rules
are clarified and confirmed.

### 5. Technical and Architecture Decisions

| ID | Topic | Documented Decision | Status |
|---|---|---|---|
| DEC-021 | Frontend | The application uses a single-page HTML interface named Index.html. | Documented |
| DEC-022 | Backend | Google Apps Script Web App serves as the integrated backend. | Documented |
| DEC-023 | Database | Google Sheets is used as the application's database. | Documented |
| DEC-024 | Admin access | Administrative access is protected by an Admin PIN. | Documented |
| DEC-025 | Customer login | Customer account registration and login are not required. | Documented |
| DEC-026 | WhatsApp integration | WhatsApp communication uses click-to-chat links rather than automatic message sending through a paid messaging API. | Documented |
| DEC-027 | Local preview | Local HTML preview uses browser-based localStorage behavior, while integrated operation requires the Apps Script environment. | Documented |
| DEC-028 | Database structure | The Database_Schema.md and CONTEXT.md documents describe different database structures. | Verification Required |

### 6. Product Scope

The following items are documented as outside the intended
project scope:

- Online payment processing.
- Customer account registration and login.
- KTP and SIM document uploads.
- GPS vehicle tracking.
- Native mobile application development.
- Customer selection of a specific driver's identity.

These scope boundaries are recorded in the Product Requirements
Document and related project materials.

### 7. Open Decisions and Verification Items

The following matters remain open or require further verification.

| ID | Topic | Outstanding Matter | Status |
|---|---|---|---|
| OPEN-001 | Child car seat | Confirm the billing basis and calculation rules. | Open |
| OPEN-002 | Vehicle delivery | Confirm the billing basis for Cikarang delivery. | Open |
| OPEN-003 | Extra driver hours | Clarify the triggering conditions and applicable billing rules. | Open |
| OPEN-004 | Late return | Clarify partial-hour treatment, additional rental days, and repeated charges after the initial late-return period. | Open |
| OPEN-005 | Cancellation and no-show | Define the applicable cancellation, no-show, and refund policies. | Open |
| OPEN-006 | Driver availability | Verify the actual driver roster, qualifications, and operational availability. | Verification Required |
| OPEN-007 | Database structure | Reconcile the six-tab structure described in CONTEXT.md with the seven-tab Database_Schema.md structure. | Verification Required |
| OPEN-008 | Deployment | Verify whether the Google Apps Script Web App has been deployed and record its deployment status. | Verification Required |
| OPEN-009 | Manual QA | Execute the manual QA checklist and record actual results and supporting evidence. | Verification Required |
| OPEN-010 | BR-10 traceability | Ensure the additional driver-preference rule is consistently represented in the PRD summary and related requirements documents. | Verification Required |

### 8. Testing and Evidence Notes

The existence of a documented feature or business rule
does not establish that it has passed operational testing.

The available project materials distinguish between:

- Local logic-check records.
- Automated or mocked test results.
- Manual QA checklist execution.
- Integrated testing in the Google Apps Script environment.
- Live deployment and operational verification.

The manual QA checklist must not be considered passed
until actual test results and supporting evidence are recorded.

### 9. Decision Management Principles

All project decisions should follow these principles:

- Record decisions accurately and clearly.
- Identify the supporting project document or evidence.
- Distinguish documented decisions from unresolved matters.
- Do not convert assumptions into confirmed business rules.
- Review affected requirements and technical documents when a decision changes.
- Maintain consistency between business rules, PRD, user stories, source code, and testing records.
- Preserve changes through Git commit history.

### 10. Document Maintenance

This Decision Log should be updated whenever a significant
business, product, technical, or project management decision
is made or revised.

Each new decision should receive a unique identifier
and include its topic, description, status, and supporting
reference.

Open items should be updated only when supporting information
or an explicit project decision becomes available.

All document revisions should be recorded through Git commits.
