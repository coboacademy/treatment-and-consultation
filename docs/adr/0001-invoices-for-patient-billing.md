# Bill patients with invoices, not a running balance or per visit

Billing used to live on the visit, but vaccine courses belong to the patient and have no visit, so their doses could not be billed. Billing now belongs to the patient: services create charges at the price of the day, staff group charges into numbered invoices, and each payment belongs to exactly one invoice. Invoices are never edited, only voided, so the record of what was asked for and paid stays intact.

## Considered Options

- **Keep billing on the visit**: rejected because every vaccine dose would need a visit.
- **One running balance per patient**: simpler, but gives no numbered document with its own status and payments.

## Consequences

- A payment cannot exceed its invoice's balance, so patients never hold credit.
- A service on an active invoice cannot change in ways that affect money until that invoice is voided.
