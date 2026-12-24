# Keep medicine stock in batches with permanent stock records

A medicine used to have one stock number that anyone could change without a trace. Expired medicine could not be told apart from usable medicine, and a wrong count could not be explained. Stock now belongs to batches with an expiry date, and every change is saved as a stock record that is never edited or deleted.

## Considered Options

- **One number per medicine**: simpler, but cannot block expired stock, and adding batches later would mean guessing the batch of existing stock.
- **Staff choose the batch when dispensing**: more exact, but slower. The system uses the batch that expires first instead.

## Consequences

- A mistake is fixed with a new opposite record.
- Staff may take a different box from the shelf than the batch recorded; an adjustment corrects this.
- Stock from before batches has an unknown expiry date and is used first.
- Dispensing records from before batches have no batch, so deleting one changes no stock.
