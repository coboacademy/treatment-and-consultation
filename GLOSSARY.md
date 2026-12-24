# Clinic

The language of a clinic that treats patients, vaccinates them and bills them for both.

## Language

### Care

**Visit**:
One episode of care for a patient, from arrival until it is closed.
_Avoid_: Encounter, admission

**Appointment**:
A planned time for one patient to come to the clinic, with an optional doctor. It is Scheduled until the patient has Arrived, it is cancelled, or it becomes a **No Show**.
_Avoid_: Booking, reservation

**Arrived**:
The patient came for the **Appointment**. This starts or links a **Visit**, except for a vaccination, which needs none.
_Avoid_: Completed, checked in

**No Show**:
An **Appointment** the patient did not come to, marked by staff.
_Avoid_: Missed, absent

**Vaccine Course**:
A patient's planned series of doses of one vaccine. It belongs to the patient, not to a **Visit**.
_Avoid_: Vaccination series, vaccination schedule

**Waived Dose**:
A dose of a **Vaccine Course** that staff decided not to give. The course moves on to the next dose, and no **Charge** is made.
_Avoid_: Skipped dose, missed dose

### Stock

**Batch**:
A quantity of one medicine that shares an expiry date and, when known, a batch number and unit cost.
_Avoid_: Lot, stock item

**Opening Stock**:
Medicine already on the shelf when its stock is first entered, with no supplier.
_Avoid_: Initial stock, starting balance

**Stock Adjustment**:
A correction that adds to or removes from the quantity of one **Batch**, with a reason. It never changes what a patient owes; an amount taken off an **Invoice** is a **Discount**.
_Avoid_: Write-off, stock edit

**Stock Warning**:
A sign that a medicine is low, expiring soon or expired. Low means the quantity without expired stock is at or below the medicine's own "low stock at" number. Expiring soon means a **Batch** with stock left expires within 90 days; expired means such a **Batch** is past its expiry date.
_Avoid_: Alert, notification

**Supplier**:
A company or person the clinic buys medicine from.
_Avoid_: Vendor, provider

**Purchase**:
Medicine received from one **Supplier** on one date, recorded after it arrives. Each of its lines adds one **Batch** to stock.
_Avoid_: Purchase order, delivery, receipt

### Billing

**Charge**:
An amount a patient owes for one service, at the price in force on the day of that service.
_Avoid_: Fee, cost, billing item

**Invoice**:
A numbered request for payment that groups one or more **Charges** of a single patient, less an optional **Discount**.
_Avoid_: Bill, billing, statement

**Discount**:
An amount taken off a whole **Invoice**, with a reason.
_Avoid_: Adjustment, waiver

**Waive**:
To decide, with a reason, that a **Charge** will not be collected. Unlike a **Discount**, it applies to one **Charge** before it is invoiced.
_Avoid_: Write off, void

**Payment**:
Money received from a patient towards one **Invoice**, on a given date and by a given method.
_Avoid_: Paid amount, transaction

**Void**:
To cancel an **Invoice**, **Payment** or **Purchase** with a reason while keeping it on record. Voiding a **Purchase** also removes its **Batches** from stock.
_Avoid_: Delete, cancel, refund
