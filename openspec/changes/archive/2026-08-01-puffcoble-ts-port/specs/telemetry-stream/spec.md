## ADDED Requirements

### Requirement: Async iterable telemetry stream
`device.telemetry.stream({ intervalMs?, paths?, signal? })` SHALL return an `AsyncIterable<TelemetrySnapshot>`. Each iteration reads the configured path set, constructs a `TelemetrySnapshot`, yields it, and waits `intervalMs` before the next iteration. The caller breaks the loop (or aborts the signal) to stop.

#### Scenario: Stream yields snapshots
- **WHEN** a caller does `for await (const snap of device.telemetry.stream({ intervalMs: 250 }))`
- **THEN** a `TelemetrySnapshot` is yielded approximately every 250ms

#### Scenario: Caller stops the stream
- **WHEN** the caller breaks out of the `for await` loop
- **THEN** no further reads are issued and the iterable completes

#### Scenario: AbortSignal stops the stream
- **WHEN** the `signal` passed to `stream()` is aborted
- **THEN** the next iteration rejects with `AbortError` (or completes cleanly if already between reads)

### Requirement: Default path set
When `paths` is not specified, the stream SHALL read the default PuffcoBLE telemetry path set: opState (`/p/app/stat/id`), heater temp (`/p/app/htr/temp`), battery level (`/p/bat/cap`), battery charge state (`/p/bat/chg/stat`), chamber type (`/p/htr/chmt`), and active profile (`/p/app/hcs`).

#### Scenario: Default paths
- **WHEN** `device.telemetry.stream({ intervalMs: 1000 })` is called without `paths`
- **THEN** each snapshot reads the default 6 paths

### Requirement: Custom path set
When `paths` is an array of `{ key, name, type }` objects, the stream SHALL read exactly those paths and map each decoded value to the `key` on the snapshot.

#### Scenario: Custom paths
- **WHEN** `device.telemetry.stream({ paths: [{ key: 'heaterTempC', name: '/p/app/htr/temp', type: 'float32' }] })` is called
- **THEN** each snapshot reads only `/p/app/htr/temp` and maps it to `heaterTempC`

### Requirement: Default interval
When `intervalMs` is not specified, the default SHALL be 1000ms.

#### Scenario: Default cadence
- **WHEN** `device.telemetry.stream()` is called without `intervalMs`
- **THEN** snapshots are yielded approximately every 1000ms

### Requirement: TelemetrySnapshot shape
The `TelemetrySnapshot` SHALL be a plain object with a `ts` field (ms epoch) and one field per path read. The default snapshot SHALL include: `ts`, `opState`, `heaterTempC`, `batteryLevel`, `batteryChargeState`, `chamberType`, `activeProfile`.

#### Scenario: Snapshot shape
- **WHEN** a default-path snapshot is yielded
- **THEN** it has `ts`, `opState`, `heaterTempC`, `batteryLevel`, `batteryChargeState`, `chamberType`, `activeProfile` fields

### Requirement: Partial-failure tolerance
A single path read failure within one iteration SHALL NOT abort the stream. The failed field SHALL be set to `null` and the next path is read. The stream continues to the next iteration on the next `intervalMs` tick.

#### Scenario: One path fails
- **WHEN** `/p/bat/cap` read throws but the other 5 paths succeed
- **THEN** the snapshot has `batteryLevel: null` and the other fields populated, and the stream yields the snapshot and continues

### Requirement: No internal scheduler when idle
The stream SHALL NOT poll in the background when no caller is iterating. The poll loop is tied to the `for await` consumer; if the consumer pauses (e.g. awaits another promise), the next read is delayed until the consumer resumes.

#### Scenario: No background polling
- **WHEN** the caller awaits a separate promise between iterations
- **THEN** no telemetry reads occur during that await