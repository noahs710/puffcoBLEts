// puffcoble-ts — typed errors.
//
// All library-thrown errors extend PuffcoError so callers can catch by
// type instead of regex on .message. Each subclass carries the
// structured fields useful for that failure mode.

/** Base class for every error thrown by puffcoble-ts. */
export class PuffcoError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = 'PuffcoError';
  }
}

/** Thrown when requestDevice() returns no device, the chooser is
 *  cancelled, or connectLastKnown() finds no granted device. */
export class PuffcoDeviceNotFound extends PuffcoError {
  constructor(message: string, cause?: unknown) {
    super(message, cause);
    this.name = 'PuffcoDeviceNotFound';
  }
}

/** Thrown when any device method is called before connect() resolves
 *  or after disconnect() is called. */
export class PuffcoNotConnected extends PuffcoError {
  constructor(message = 'PuffcoDevice is not connected') {
    super(message);
    this.name = 'PuffcoNotConnected';
  }
}

/** Thrown when the Lorax auth handshake fails: short seed, non-zero
 *  UNLOCK_ACCESS status, or crypto.subtle unavailable. */
export class PuffcoAuthError extends PuffcoError {
  constructor(message: string, cause?: unknown) {
    super(message, cause);
    this.name = 'PuffcoAuthError';
  }
}

/** Thrown when a command's reply does not arrive within timeoutMs. */
export class PuffcoTimeoutError extends PuffcoError {
  constructor(
    message: string,
    public readonly opcode: number,
    public readonly seq: number,
  ) {
    super(message);
    this.name = 'PuffcoTimeoutError';
  }
}

/** Thrown when a reply arrives with a non-zero status byte. */
export class PuffcoReplyError extends PuffcoError {
  constructor(
    message: string,
    public readonly status: number,
    public readonly opcode: number,
    public readonly seq: number,
  ) {
    super(message);
    this.name = 'PuffcoReplyError';
  }
}

/** Thrown when writeValue on the COMMAND characteristic fails for a
 *  reason other than timeout (GATT error, network error, etc.). */
export class PuffcoWriteError extends PuffcoError {
  constructor(message: string, cause?: unknown) {
    super(message, cause);
    this.name = 'PuffcoWriteError';
  }
}

/** Thrown when navigator.bluetooth is undefined at connect time. */
export class PuffcoUnsupportedBrowser extends PuffcoError {
  constructor(message = 'Web Bluetooth is not available in this browser') {
    super(message);
    this.name = 'PuffcoUnsupportedBrowser';
  }
}