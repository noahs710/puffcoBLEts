## ADDED Requirements

### Requirement: Get access seed
The auth handshake SHALL issue a GET_ACCESS_SEED command (opcode 0x00) and expect a 16-byte seed in reply.

#### Scenario: Seed retrieved
- **WHEN** `authenticate()` is called after connect
- **THEN** a GET_ACCESS_SEED command is issued and a 16-byte seed is returned

#### Scenario: Short seed
- **WHEN** the reply is shorter than 16 bytes
- **THEN** `authenticate()` rejects with `PuffcoAuthError`

### Requirement: Derive access key via SHA-256
The access key SHALL be `SHA-256(handshake_key || seed)` truncated to the first 16 bytes, where `handshake_key` is the base64-decoded `LORAX_KEY` constant (`'ZMZFYlbyb1scoSc3pd1x+w=='`).

#### Scenario: Key derivation
- **WHEN** the 16-byte handshake key is concatenated with the 16-byte seed
- **THEN** SHA-256 of the 32-byte buffer is computed and the first 16 bytes become the access key

### Requirement: Unlock access
The auth handshake SHALL issue an UNLOCK_ACCESS command (opcode 0x01) with the 16-byte access key as the body. A successful reply (empty payload, status 0) completes authentication.

#### Scenario: Unlock succeeds
- **WHEN** the 16-byte access key is sent via UNLOCK_ACCESS
- **THEN** the reply has status 0 and an empty payload, and authentication completes

#### Scenario: Unlock fails
- **WHEN** the UNLOCK_ACCESS reply has a non-zero status
- **THEN** `authenticate()` rejects with `PuffcoAuthError`

### Requirement: Automatic auth on connect
`connect()` SHALL call `authenticate()` automatically after GATT connects and bonding is triggered. The caller MUST NOT need to authenticate manually.

#### Scenario: Auth runs on connect
- **WHEN** `connect()` resolves successfully
- **THEN** authentication has already completed and the device is ready for Lorax commands

### Requirement: Disclosed key constant
The library SHALL export `LORAX_KEY_B64 = 'ZMZFYlbyb1scoSc3pd1x+w=='` (the disclosed Lorax handshake key from puff-social/commons, identical to PuffcoBLE's `UnlockKeys.LORAX_KEY`).

#### Scenario: Key exported
- **WHEN** a caller imports the auth module
- **THEN** `LORAX_KEY_B64` is available as a base64 string