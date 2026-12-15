# Print Desk • synthetic brief

A fictional print shop needs a quick, read-only quote for one order. The clerk enters the inputs and requests a dollar total. No tax, account lookup, order storage or payment is in scope. Membership is self-declared for the estimate. The server alone sets prices. Invalid input must return a generic rejection without a quote.

## S-001 • Get a base print quote

Charge 10 cents per page. Require pages, a JSON integer between 1 and 500 inclusive. Reject other types, out-of-range values and extra fields.

## S-002 • Include optional binding

Keep page pricing. Require exactly pages and bound, a boolean. Add 200 cents once for bound=true, zero for false. Reject invalid or missing values and extra fields.

## S-003 • Apply the member discount

Keep page and binding rules. Require exactly pages, bound and member, where member must be boolean. For member=true and subtotal INCLUDING binding at least 1000 cents, subtract 100 cents once. Otherwise use full subtotal. Reject invalid or missing values and extra fields.

These are invented requirements for a blind rehearsal. There are no customer observations, approvals, baselines, or claims of realised impact.
