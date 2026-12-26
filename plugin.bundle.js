#!/usr/bin/env node
var __getOwnPropNames = Object.getOwnPropertyNames;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};

// node_modules/ws/lib/constants.js
var require_constants = __commonJS({
  "node_modules/ws/lib/constants.js"(exports2, module2) {
    "use strict";
    var BINARY_TYPES = ["nodebuffer", "arraybuffer", "fragments"];
    var hasBlob = typeof Blob !== "undefined";
    if (hasBlob) BINARY_TYPES.push("blob");
    module2.exports = {
      BINARY_TYPES,
      CLOSE_TIMEOUT: 3e4,
      EMPTY_BUFFER: Buffer.alloc(0),
      GUID: "258EAFA5-E914-47DA-95CA-C5AB0DC85B11",
      hasBlob,
      kForOnEventAttribute: /* @__PURE__ */ Symbol("kIsForOnEventAttribute"),
      kListener: /* @__PURE__ */ Symbol("kListener"),
      kStatusCode: /* @__PURE__ */ Symbol("status-code"),
      kWebSocket: /* @__PURE__ */ Symbol("websocket"),
      NOOP: () => {
      }
    };
  }
});

// node_modules/ws/lib/buffer-util.js
var require_buffer_util = __commonJS({
  "node_modules/ws/lib/buffer-util.js"(exports2, module2) {
    "use strict";
    var { websocketMask, websocketUnmask } = require("http");
    var {
      types: { isAnyArrayBuffer }
    } = require("util");
    var { EMPTY_BUFFER } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    function concat(list, totalLength) {
      if (list.length === 0) return EMPTY_BUFFER;
      if (list.length === 1) return list[0];
      const target = Buffer.allocUnsafe(totalLength);
      let offset = 0;
      for (let i = 0; i < list.length; i++) {
        const buf = list[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function concatSlow(list, totalLength) {
      if (list.length === 0) return EMPTY_BUFFER;
      if (list.length === 1) {
        const buf = list[0];
        if (buf.length === buf.buffer.byteLength) return buf;
        const target2 = Buffer.allocUnsafeSlow(buf.length);
        target2.set(buf);
        return target2;
      }
      const target = Buffer.allocUnsafeSlow(totalLength);
      let offset = 0;
      for (let i = 0; i < list.length; i++) {
        const buf = list[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function _mask(source, mask, output, offset, length) {
      for (let i = 0; i < length; i++) {
        output[offset + i] = source[i] ^ mask[i & 3];
      }
    }
    function _unmask(buffer, mask) {
      for (let i = 0; i < buffer.length; i++) {
        buffer[i] ^= mask[i & 3];
      }
    }
    function toArrayBuffer(buf) {
      if (buf.length === buf.buffer.byteLength) {
        return buf.buffer;
      }
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
    }
    function toBuffer(data) {
      toBuffer.readOnly = true;
      if (Buffer.isBuffer(data)) return data;
      let buf;
      if (isAnyArrayBuffer(data)) {
        buf = new FastBuffer(data);
      } else if (ArrayBuffer.isView(data)) {
        buf = new FastBuffer(data.buffer, data.byteOffset, data.byteLength);
      } else {
        buf = Buffer.from(data);
        toBuffer.readOnly = false;
      }
      return buf;
    }
    module2.exports = {
      concat,
      concatSlow,
      mask: _mask,
      toArrayBuffer,
      toBuffer,
      unmask: _unmask
    };
    if (websocketMask) {
      module2.exports.mask = function(source, mask, output, offset, length) {
        if (length < 24) _mask(source, mask, output, offset, length);
        else websocketMask(source, mask, output, offset, length);
      };
      module2.exports.unmask = function(buffer, mask) {
        if (buffer.length < 24) _unmask(buffer, mask);
        else websocketUnmask(buffer, mask);
      };
    } else if (!process.env.WS_NO_BUFFER_UTIL) {
      try {
        const bufferUtil = require("bufferutil");
        module2.exports.mask = function(source, mask, output, offset, length) {
          if (length < 48) _mask(source, mask, output, offset, length);
          else bufferUtil.mask(source, mask, output, offset, length);
        };
        module2.exports.unmask = function(buffer, mask) {
          if (buffer.length < 32) _unmask(buffer, mask);
          else bufferUtil.unmask(buffer, mask);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/limiter.js
var require_limiter = __commonJS({
  "node_modules/ws/lib/limiter.js"(exports2, module2) {
    "use strict";
    var kDone = /* @__PURE__ */ Symbol("kDone");
    var kRun = /* @__PURE__ */ Symbol("kRun");
    var Limiter = class {
      /**
       * Creates a new `Limiter`.
       *
       * @param {Number} [concurrency=Infinity] The maximum number of jobs allowed
       *     to run concurrently
       */
      constructor(concurrency) {
        this[kDone] = () => {
          this.pending--;
          this[kRun]();
        };
        this.concurrency = concurrency || Infinity;
        this.jobs = [];
        this.pending = 0;
      }
      /**
       * Adds a job to the queue.
       *
       * @param {Function} job The job to run
       * @public
       */
      add(job) {
        this.jobs.push(job);
        this[kRun]();
      }
      /**
       * Removes a job from the queue and runs it if possible.
       *
       * @private
       */
      [kRun]() {
        if (this.pending === this.concurrency) return;
        if (this.jobs.length) {
          const job = this.jobs.shift();
          this.pending++;
          job(this[kDone]);
        }
      }
    };
    module2.exports = Limiter;
  }
});

// node_modules/ws/lib/permessage-deflate.js
var require_permessage_deflate = __commonJS({
  "node_modules/ws/lib/permessage-deflate.js"(exports2, module2) {
    "use strict";
    var zlib = require("zlib");
    var bufferUtil = require_buffer_util();
    var Limiter = require_limiter();
    var { kStatusCode, NOOP } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    var TRAILER = Buffer.from([0, 0, 255, 255]);
    var kPerMessageDeflate = /* @__PURE__ */ Symbol("permessage-deflate");
    var kTotalLength = /* @__PURE__ */ Symbol("total-length");
    var kCallback = /* @__PURE__ */ Symbol("callback");
    var kBuffers = /* @__PURE__ */ Symbol("buffers");
    var windowBitsRegex = /^(?:[89]|1[0-5])$/;
    var zlibLimiter;
    var PerMessageDeflate = class {
      /**
       * Creates a PerMessageDeflate instance.
       *
       * @param {Object} [options] Configuration options
       * @param {(Boolean|Number)} [options.clientMaxWindowBits] Advertise support
       *     for, or request, a custom client window size
       * @param {Boolean} [options.clientNoContextTakeover=false] Advertise/
       *     acknowledge disabling of client context takeover
       * @param {Number} [options.concurrencyLimit=10] The number of concurrent
       *     calls to zlib
       * @param {Boolean} [options.isServer=false] Create the instance in either
       *     server or client mode
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {(Boolean|Number)} [options.serverMaxWindowBits] Request/confirm the
       *     use of a custom server window size
       * @param {Boolean} [options.serverNoContextTakeover=false] Request/accept
       *     disabling of server context takeover
       * @param {Number} [options.threshold=1024] Size (in bytes) below which
       *     messages should not be compressed if context takeover is disabled
       * @param {Object} [options.zlibDeflateOptions] Options to pass to zlib on
       *     deflate
       * @param {Object} [options.zlibInflateOptions] Options to pass to zlib on
       *     inflate
       */
      constructor(options) {
        this._options = options || {};
        this._threshold = this._options.threshold !== void 0 ? this._options.threshold : 1024;
        this._maxPayload = this._options.maxPayload | 0;
        this._isServer = !!this._options.isServer;
        this._deflate = null;
        this._inflate = null;
        this.params = null;
        if (!zlibLimiter) {
          const concurrency = this._options.concurrencyLimit !== void 0 ? this._options.concurrencyLimit : 10;
          zlibLimiter = new Limiter(concurrency);
        }
      }
      /**
       * @type {String}
       */
      static get extensionName() {
        return "permessage-deflate";
      }
      /**
       * Create an extension negotiation offer.
       *
       * @return {Object} Extension parameters
       * @public
       */
      offer() {
        const params = {};
        if (this._options.serverNoContextTakeover) {
          params.server_no_context_takeover = true;
        }
        if (this._options.clientNoContextTakeover) {
          params.client_no_context_takeover = true;
        }
        if (this._options.serverMaxWindowBits) {
          params.server_max_window_bits = this._options.serverMaxWindowBits;
        }
        if (this._options.clientMaxWindowBits) {
          params.client_max_window_bits = this._options.clientMaxWindowBits;
        } else if (this._options.clientMaxWindowBits == null) {
          params.client_max_window_bits = true;
        }
        return params;
      }
      /**
       * Accept an extension negotiation offer/response.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Object} Accepted configuration
       * @public
       */
      accept(configurations) {
        configurations = this.normalizeParams(configurations);
        this.params = this._isServer ? this.acceptAsServer(configurations) : this.acceptAsClient(configurations);
        return this.params;
      }
      /**
       * Releases all resources used by the extension.
       *
       * @public
       */
      cleanup() {
        if (this._inflate) {
          this._inflate.close();
          this._inflate = null;
        }
        if (this._deflate) {
          const callback = this._deflate[kCallback];
          this._deflate.close();
          this._deflate = null;
          if (callback) {
            callback(
              new Error(
                "The deflate stream was closed while data was being processed"
              )
            );
          }
        }
      }
      /**
       *  Accept an extension negotiation offer.
       *
       * @param {Array} offers The extension negotiation offers
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsServer(offers) {
        const opts = this._options;
        const accepted = offers.find((params) => {
          if (opts.serverNoContextTakeover === false && params.server_no_context_takeover || params.server_max_window_bits && (opts.serverMaxWindowBits === false || typeof opts.serverMaxWindowBits === "number" && opts.serverMaxWindowBits > params.server_max_window_bits) || typeof opts.clientMaxWindowBits === "number" && (typeof params.client_max_window_bits === "number" ? opts.clientMaxWindowBits > params.client_max_window_bits : !params.client_max_window_bits)) {
            return false;
          }
          return true;
        });
        if (!accepted) {
          throw new Error("None of the extension offers can be accepted");
        }
        if (opts.serverNoContextTakeover) {
          accepted.server_no_context_takeover = true;
        }
        if (opts.clientNoContextTakeover) {
          accepted.client_no_context_takeover = true;
        }
        if (typeof opts.serverMaxWindowBits === "number") {
          accepted.server_max_window_bits = opts.serverMaxWindowBits;
        }
        if (typeof opts.clientMaxWindowBits === "number") {
          accepted.client_max_window_bits = opts.clientMaxWindowBits;
        } else if (accepted.client_max_window_bits === true || opts.clientMaxWindowBits === false) {
          delete accepted.client_max_window_bits;
        }
        return accepted;
      }
      /**
       * Accept the extension negotiation response.
       *
       * @param {Array} response The extension negotiation response
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsClient(response) {
        if (response.length > 1) {
          throw new Error("Multiple extension negotiation responses");
        }
        const params = response[0];
        if (!params.client_no_context_takeover) {
          if (this._options.clientNoContextTakeover) {
            params.client_no_context_takeover = true;
          }
        } else if (this._options.clientNoContextTakeover === false) {
          throw new Error('Unexpected parameter "client_no_context_takeover"');
        }
        if (this._options.serverNoContextTakeover && !params.server_no_context_takeover) {
          throw new Error('Missing parameter "server_no_context_takeover"');
        }
        if (!params.client_max_window_bits) {
          if (typeof this._options.clientMaxWindowBits === "number") {
            params.client_max_window_bits = this._options.clientMaxWindowBits;
          }
        } else if (this._options.clientMaxWindowBits === false || typeof this._options.clientMaxWindowBits === "number" && params.client_max_window_bits > this._options.clientMaxWindowBits) {
          throw new Error(
            'Unexpected or invalid parameter "client_max_window_bits"'
          );
        }
        if (typeof this._options.serverMaxWindowBits === "number" && (!params.server_max_window_bits || params.server_max_window_bits > this._options.serverMaxWindowBits)) {
          throw new Error('Missing or invalid parameter "server_max_window_bits"');
        }
        return params;
      }
      /**
       * Normalize parameters.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Array} The offers/response with normalized parameters
       * @private
       */
      normalizeParams(configurations) {
        configurations.forEach((params) => {
          Object.keys(params).forEach((key) => {
            let value = params[key];
            if (value.length > 1) {
              throw new Error(`Parameter "${key}" must have only a single value`);
            }
            value = value[0];
            if (key === "client_max_window_bits") {
              if (value !== true) {
                if (!windowBitsRegex.test(value)) {
                  throw new TypeError(
                    `Invalid value for parameter "${key}": ${value}`
                  );
                }
                value = +value;
              } else if (!this._isServer) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else if (key === "server_max_window_bits") {
              if (!windowBitsRegex.test(value)) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
              value = +value;
            } else if (key === "client_no_context_takeover" || key === "server_no_context_takeover") {
              if (value !== true) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else {
              throw new Error(`Unknown parameter "${key}"`);
            }
            params[key] = value;
          });
        });
        return configurations;
      }
      /**
       * Decompress data. Concurrency limited.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      decompress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._decompress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Compress data. Concurrency limited.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      compress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._compress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Decompress data.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _decompress(data, fin, callback) {
        const endpoint = this._isServer ? "client" : "server";
        if (!this._inflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._inflate = zlib.createInflateRaw({
            ...this._options.zlibInflateOptions,
            windowBits
          });
          this._inflate[kPerMessageDeflate] = this;
          this._inflate[kTotalLength] = 0;
          this._inflate[kBuffers] = [];
          this._inflate.on("error", inflateOnError);
          this._inflate.on("data", inflateOnData);
        }
        this._inflate[kCallback] = callback;
        this._inflate.write(data);
        if (fin) this._inflate.write(TRAILER);
        this._inflate.flush(() => {
          if (!this._inflate) {
            return;
          }
          const concat = fin ? bufferUtil.concat : bufferUtil.concatSlow;
          const data2 = concat(this._inflate[kBuffers], this._inflate[kTotalLength]);
          if (this._inflate._readableState.endEmitted) {
            this._inflate.close();
            this._inflate = null;
          } else {
            this._inflate[kTotalLength] = 0;
            this._inflate[kBuffers] = [];
            if (fin && this.params[`${endpoint}_no_context_takeover`]) {
              this._inflate.reset();
            }
          }
          callback(null, data2);
        });
      }
      /**
       * Compress data.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _compress(data, fin, callback) {
        const endpoint = this._isServer ? "server" : "client";
        if (!this._deflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._deflate = zlib.createDeflateRaw({
            ...this._options.zlibDeflateOptions,
            windowBits
          });
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          this._deflate.on("data", deflateOnData);
        }
        this._deflate[kCallback] = callback;
        this._deflate.write(data);
        this._deflate.flush(zlib.Z_SYNC_FLUSH, () => {
          if (!this._deflate) {
            return;
          }
          let data2 = bufferUtil.concat(
            this._deflate[kBuffers],
            this._deflate[kTotalLength]
          );
          if (fin) {
            data2 = new FastBuffer(data2.buffer, data2.byteOffset, data2.length - 4);
          }
          this._deflate[kCallback] = null;
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          if (fin && this.params[`${endpoint}_no_context_takeover`]) {
            this._deflate.reset();
          }
          callback(null, data2);
        });
      }
    };
    module2.exports = PerMessageDeflate;
    function deflateOnData(chunk) {
      this[kBuffers].push(chunk);
      this[kTotalLength] += chunk.length;
    }
    function inflateOnData(chunk) {
      this[kTotalLength] += chunk.length;
      if (this[kPerMessageDeflate]._maxPayload < 1 || this[kTotalLength] <= this[kPerMessageDeflate]._maxPayload) {
        this[kBuffers].push(chunk);
        return;
      }
      this.removeListener("data", inflateOnData);
      this.removeListener("error", inflateOnError);
      this.on("error", NOOP);
      this.close();
      this[kPerMessageDeflate]._inflate = null;
      const err = new RangeError("Max payload size exceeded");
      err.code = "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH";
      err[kStatusCode] = 1009;
      this[kCallback](err);
    }
    function inflateOnError(err) {
      this[kPerMessageDeflate]._inflate = null;
      err[kStatusCode] = 1007;
      this[kCallback](err);
    }
  }
});

// node_modules/ws/lib/validation.js
var require_validation = __commonJS({
  "node_modules/ws/lib/validation.js"(exports2, module2) {
    "use strict";
    var { isUtf8 } = require("buffer");
    var { hasBlob } = require_constants();
    var tokenChars = [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 0 - 15
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 16 - 31
      0,
      1,
      0,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      1,
      1,
      0,
      1,
      1,
      0,
      // 32 - 47
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      // 48 - 63
      0,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 64 - 79
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      1,
      1,
      // 80 - 95
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 96 - 111
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      1,
      0,
      1,
      0
      // 112 - 127
    ];
    function isValidStatusCode(code) {
      return code >= 1e3 && code <= 1014 && code !== 1004 && code !== 1005 && code !== 1006 || code >= 3e3 && code <= 4999;
    }
    function _isValidUTF8(buf) {
      const len = buf.length;
      let i = 0;
      while (i < len) {
        if ((buf[i] & 128) === 0) {
          i++;
        } else if ((buf[i] & 224) === 192) {
          if (i + 1 === len || (buf[i + 1] & 192) !== 128 || (buf[i] & 254) === 192) {
            return false;
          }
          i += 2;
        } else if ((buf[i] & 240) === 224) {
          if (i + 2 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || buf[i] === 224 && (buf[i + 1] & 224) === 128 || // Overlong
          buf[i] === 237 && (buf[i + 1] & 224) === 160) {
            return false;
          }
          i += 3;
        } else if ((buf[i] & 248) === 240) {
          if (i + 3 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || (buf[i + 3] & 192) !== 128 || buf[i] === 240 && (buf[i + 1] & 240) === 128 || // Overlong
          buf[i] === 244 && buf[i + 1] > 143 || buf[i] > 244) {
            return false;
          }
          i += 4;
        } else {
          return false;
        }
      }
      return true;
    }
    function isBlob(value) {
      return hasBlob && typeof value === "object" && typeof value.arrayBuffer === "function" && typeof value.type === "string" && typeof value.stream === "function" && (value[Symbol.toStringTag] === "Blob" || value[Symbol.toStringTag] === "File");
    }
    module2.exports = {
      isBlob,
      isValidStatusCode,
      isValidUTF8: _isValidUTF8,
      tokenChars
    };
    if (isUtf8) {
      module2.exports.isValidUTF8 = function(buf) {
        return buf.length < 24 ? _isValidUTF8(buf) : isUtf8(buf);
      };
    } else if (!process.env.WS_NO_UTF_8_VALIDATE) {
      try {
        const isValidUTF8 = require("utf-8-validate");
        module2.exports.isValidUTF8 = function(buf) {
          return buf.length < 32 ? _isValidUTF8(buf) : isValidUTF8(buf);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/receiver.js
var require_receiver = __commonJS({
  "node_modules/ws/lib/receiver.js"(exports2, module2) {
    "use strict";
    var { Writable } = require("stream");
    var PerMessageDeflate = require_permessage_deflate();
    var {
      BINARY_TYPES,
      EMPTY_BUFFER,
      kStatusCode,
      kWebSocket
    } = require_constants();
    var { concat, toArrayBuffer, unmask } = require_buffer_util();
    var { isValidStatusCode, isValidUTF8 } = require_validation();
    var FastBuffer = Buffer[Symbol.species];
    var GET_INFO = 0;
    var GET_PAYLOAD_LENGTH_16 = 1;
    var GET_PAYLOAD_LENGTH_64 = 2;
    var GET_MASK = 3;
    var GET_DATA = 4;
    var INFLATING = 5;
    var DEFER_EVENT = 6;
    var Receiver = class extends Writable {
      /**
       * Creates a Receiver instance.
       *
       * @param {Object} [options] Options object
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {String} [options.binaryType=nodebuffer] The type for binary data
       * @param {Object} [options.extensions] An object containing the negotiated
       *     extensions
       * @param {Boolean} [options.isServer=false] Specifies whether to operate in
       *     client or server mode
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       */
      constructor(options = {}) {
        super();
        this._allowSynchronousEvents = options.allowSynchronousEvents !== void 0 ? options.allowSynchronousEvents : true;
        this._binaryType = options.binaryType || BINARY_TYPES[0];
        this._extensions = options.extensions || {};
        this._isServer = !!options.isServer;
        this._maxBufferedChunks = options.maxBufferedChunks | 0;
        this._maxFragments = options.maxFragments | 0;
        this._maxPayload = options.maxPayload | 0;
        this._skipUTF8Validation = !!options.skipUTF8Validation;
        this[kWebSocket] = void 0;
        this._bufferedBytes = 0;
        this._buffers = [];
        this._headIndex = 0;
        this._compressed = false;
        this._payloadLength = 0;
        this._mask = void 0;
        this._fragmented = 0;
        this._masked = false;
        this._fin = false;
        this._opcode = 0;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._numFragments = 0;
        this._fragments = [];
        this._errored = false;
        this._loop = false;
        this._state = GET_INFO;
      }
      /**
       * Implements `Writable.prototype._write()`.
       *
       * @param {Buffer} chunk The chunk of data to write
       * @param {String} encoding The character encoding of `chunk`
       * @param {Function} cb Callback
       * @private
       */
      _write(chunk, encoding, cb) {
        if (this._errored || this._opcode === 8 && this._state === GET_INFO) {
          cb();
          return;
        }
        if (this._maxBufferedChunks > 0 && this._buffers.length >= this._maxBufferedChunks) {
          cb(
            this.createError(
              RangeError,
              "Too many buffered chunks",
              false,
              1008,
              "WS_ERR_TOO_MANY_BUFFERED_PARTS"
            )
          );
          return;
        }
        this._bufferedBytes += chunk.length;
        this._buffers.push(chunk);
        this.startLoop(cb);
      }
      /**
       * Consumes `n` bytes from the buffered data.
       *
       * @param {Number} n The number of bytes to consume
       * @return {Buffer} The consumed bytes
       * @private
       */
      consume(n) {
        this._bufferedBytes -= n;
        const head = this._buffers[this._headIndex];
        if (n === head.length) {
          this._headIndex++;
          if (!this._fin && !this._compressed && this._state === GET_DATA && head.length !== head.buffer.byteLength) {
            const dst2 = Buffer.allocUnsafeSlow(n);
            dst2.set(head);
            return dst2;
          }
          return head;
        }
        if (n < head.length) {
          this._buffers[this._headIndex] = new FastBuffer(
            head.buffer,
            head.byteOffset + n,
            head.length - n
          );
          if (!this._fin && !this._compressed && this._state === GET_DATA) {
            const dst2 = Buffer.allocUnsafeSlow(n);
            dst2.set(new Uint8Array(head.buffer, head.byteOffset, n));
            return dst2;
          }
          return new FastBuffer(head.buffer, head.byteOffset, n);
        }
        let dst;
        if (!this._fin && !this._compressed && this._state === GET_DATA) {
          dst = Buffer.allocUnsafeSlow(n);
        } else {
          dst = Buffer.allocUnsafe(n);
        }
        do {
          const buf = this._buffers[this._headIndex];
          const offset = dst.length - n;
          if (n >= buf.length) {
            dst.set(buf, offset);
            this._headIndex++;
          } else {
            dst.set(new Uint8Array(buf.buffer, buf.byteOffset, n), offset);
            this._buffers[this._headIndex] = new FastBuffer(
              buf.buffer,
              buf.byteOffset + n,
              buf.length - n
            );
          }
          n -= buf.length;
        } while (n > 0);
        return dst;
      }
      /**
       * Flushes already consumed buffers.
       *
       * @private
       */
      flushConsumedBuffers() {
        if (this._headIndex === 0) return;
        this._buffers.splice(0, this._headIndex);
        this._headIndex = 0;
      }
      /**
       * Starts the parsing loop.
       *
       * @param {Function} cb Callback
       * @private
       */
      startLoop(cb) {
        this._loop = true;
        do {
          switch (this._state) {
            case GET_INFO:
              this.getInfo(cb);
              break;
            case GET_PAYLOAD_LENGTH_16:
              this.getPayloadLength16(cb);
              break;
            case GET_PAYLOAD_LENGTH_64:
              this.getPayloadLength64(cb);
              break;
            case GET_MASK:
              this.getMask();
              break;
            case GET_DATA:
              this.getData(cb);
              break;
            case INFLATING:
            case DEFER_EVENT:
              this.flushConsumedBuffers();
              this._loop = false;
              return;
          }
        } while (this._loop);
        this.flushConsumedBuffers();
        if (!this._errored) cb();
      }
      /**
       * Reads the first two bytes of a frame.
       *
       * @param {Function} cb Callback
       * @private
       */
      getInfo(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        let buf = this._buffers[this._headIndex];
        if (buf.length > 2) {
          this._bufferedBytes -= 2;
          this._buffers[this._headIndex] = new FastBuffer(
            buf.buffer,
            buf.byteOffset + 2,
            buf.length - 2
          );
        } else {
          buf = this.consume(2);
        }
        if ((buf[0] & 48) !== 0) {
          const error = this.createError(
            RangeError,
            "RSV2 and RSV3 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_2_3"
          );
          cb(error);
          return;
        }
        const compressed = (buf[0] & 64) === 64;
        if (compressed && !this._extensions[PerMessageDeflate.extensionName]) {
          const error = this.createError(
            RangeError,
            "RSV1 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_1"
          );
          cb(error);
          return;
        }
        this._fin = (buf[0] & 128) === 128;
        this._opcode = buf[0] & 15;
        this._payloadLength = buf[1] & 127;
        if (this._opcode === 0) {
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (!this._fragmented) {
            const error = this.createError(
              RangeError,
              "invalid opcode 0",
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._opcode = this._fragmented;
        } else if (this._opcode === 1 || this._opcode === 2) {
          if (this._fragmented) {
            const error = this.createError(
              RangeError,
              `invalid opcode ${this._opcode}`,
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._compressed = compressed;
        } else if (this._opcode > 7 && this._opcode < 11) {
          if (!this._fin) {
            const error = this.createError(
              RangeError,
              "FIN must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_FIN"
            );
            cb(error);
            return;
          }
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (this._payloadLength > 125 || this._opcode === 8 && this._payloadLength === 1) {
            const error = this.createError(
              RangeError,
              `invalid payload length ${this._payloadLength}`,
              true,
              1002,
              "WS_ERR_INVALID_CONTROL_PAYLOAD_LENGTH"
            );
            cb(error);
            return;
          }
        } else {
          const error = this.createError(
            RangeError,
            `invalid opcode ${this._opcode}`,
            true,
            1002,
            "WS_ERR_INVALID_OPCODE"
          );
          cb(error);
          return;
        }
        if (!this._fin && !this._fragmented) this._fragmented = this._opcode;
        this._masked = (buf[1] & 128) === 128;
        if (this._isServer) {
          if (!this._masked) {
            const error = this.createError(
              RangeError,
              "MASK must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_MASK"
            );
            cb(error);
            return;
          }
        } else if (this._masked) {
          const error = this.createError(
            RangeError,
            "MASK must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_MASK"
          );
          cb(error);
          return;
        }
        if (this._payloadLength === 126) this._state = GET_PAYLOAD_LENGTH_16;
        else if (this._payloadLength === 127) this._state = GET_PAYLOAD_LENGTH_64;
        else this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+16).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength16(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        this._payloadLength = this.consume(2).readUInt16BE(0);
        this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+64).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength64(cb) {
        if (this._bufferedBytes < 8) {
          this._loop = false;
          return;
        }
        const buf = this.consume(8);
        const num = buf.readUInt32BE(0);
        if (num > Math.pow(2, 53 - 32) - 1) {
          const error = this.createError(
            RangeError,
            "Unsupported WebSocket frame: payload length > 2^53 - 1",
            false,
            1009,
            "WS_ERR_UNSUPPORTED_DATA_PAYLOAD_LENGTH"
          );
          cb(error);
          return;
        }
        this._payloadLength = num * Math.pow(2, 32) + buf.readUInt32BE(4);
        this.haveLength(cb);
      }
      /**
       * Payload length has been read.
       *
       * @param {Function} cb Callback
       * @private
       */
      haveLength(cb) {
        if (this._payloadLength && this._opcode < 8) {
          this._totalPayloadLength += this._payloadLength;
          if (this._totalPayloadLength > this._maxPayload && this._maxPayload > 0) {
            const error = this.createError(
              RangeError,
              "Max payload size exceeded",
              false,
              1009,
              "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
            );
            cb(error);
            return;
          }
        }
        if (this._masked) this._state = GET_MASK;
        else this._state = GET_DATA;
      }
      /**
       * Reads mask bytes.
       *
       * @private
       */
      getMask() {
        if (this._bufferedBytes < 4) {
          this._loop = false;
          return;
        }
        this._mask = this.consume(4);
        this._state = GET_DATA;
      }
      /**
       * Reads data bytes.
       *
       * @param {Function} cb Callback
       * @private
       */
      getData(cb) {
        let data = EMPTY_BUFFER;
        if (this._payloadLength) {
          if (this._bufferedBytes < this._payloadLength) {
            this._loop = false;
            return;
          }
          data = this.consume(this._payloadLength);
          if (this._masked && (this._mask[0] | this._mask[1] | this._mask[2] | this._mask[3]) !== 0) {
            unmask(data, this._mask);
          }
        }
        this._mask = void 0;
        if (this._opcode > 7) {
          this.controlMessage(data, cb);
          return;
        }
        if (this._maxFragments > 0 && ++this._numFragments > this._maxFragments) {
          const error = this.createError(
            RangeError,
            "Too many message fragments",
            false,
            1008,
            "WS_ERR_TOO_MANY_BUFFERED_PARTS"
          );
          cb(error);
          return;
        }
        if (this._compressed) {
          this._state = INFLATING;
          this.decompress(data, cb);
          return;
        }
        if (data.length) {
          this._messageLength = this._totalPayloadLength;
          this._fragments.push(data);
        }
        this.dataMessage(cb);
      }
      /**
       * Decompresses data.
       *
       * @param {Buffer} data Compressed data
       * @param {Function} cb Callback
       * @private
       */
      decompress(data, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate.extensionName];
        perMessageDeflate.decompress(data, this._fin, (err, buf) => {
          if (err) return cb(err);
          if (buf.length) {
            this._messageLength += buf.length;
            if (this._messageLength > this._maxPayload && this._maxPayload > 0) {
              const error = this.createError(
                RangeError,
                "Max payload size exceeded",
                false,
                1009,
                "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
              );
              cb(error);
              return;
            }
            this._fragments.push(buf);
          }
          this.dataMessage(cb);
          if (this._state === GET_INFO) this.startLoop(cb);
        });
      }
      /**
       * Handles a data message.
       *
       * @param {Function} cb Callback
       * @private
       */
      dataMessage(cb) {
        if (!this._fin) {
          this._state = GET_INFO;
          return;
        }
        const messageLength = this._messageLength;
        const fragments = this._fragments;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._fragmented = 0;
        this._numFragments = 0;
        this._fragments = [];
        if (this._opcode === 2) {
          let data;
          if (this._binaryType === "nodebuffer") {
            data = concat(fragments, messageLength);
          } else if (this._binaryType === "arraybuffer") {
            data = toArrayBuffer(concat(fragments, messageLength));
          } else if (this._binaryType === "blob") {
            data = new Blob(fragments);
          } else {
            data = fragments;
          }
          if (this._allowSynchronousEvents) {
            this.emit("message", data, true);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", data, true);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        } else {
          const buf = concat(fragments, messageLength);
          if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
            const error = this.createError(
              Error,
              "invalid UTF-8 sequence",
              true,
              1007,
              "WS_ERR_INVALID_UTF8"
            );
            cb(error);
            return;
          }
          if (this._state === INFLATING || this._allowSynchronousEvents) {
            this.emit("message", buf, false);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", buf, false);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        }
      }
      /**
       * Handles a control message.
       *
       * @param {Buffer} data Data to handle
       * @return {(Error|RangeError|undefined)} A possible error
       * @private
       */
      controlMessage(data, cb) {
        if (this._opcode === 8) {
          if (data.length === 0) {
            this._loop = false;
            this.emit("conclude", 1005, EMPTY_BUFFER);
            this.end();
          } else {
            const code = data.readUInt16BE(0);
            if (!isValidStatusCode(code)) {
              const error = this.createError(
                RangeError,
                `invalid status code ${code}`,
                true,
                1002,
                "WS_ERR_INVALID_CLOSE_CODE"
              );
              cb(error);
              return;
            }
            const buf = new FastBuffer(
              data.buffer,
              data.byteOffset + 2,
              data.length - 2
            );
            if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
              const error = this.createError(
                Error,
                "invalid UTF-8 sequence",
                true,
                1007,
                "WS_ERR_INVALID_UTF8"
              );
              cb(error);
              return;
            }
            this._loop = false;
            this.emit("conclude", code, buf);
            this.end();
          }
          this._state = GET_INFO;
          return;
        }
        if (this._allowSynchronousEvents) {
          this.emit(this._opcode === 9 ? "ping" : "pong", data);
          this._state = GET_INFO;
        } else {
          this._state = DEFER_EVENT;
          setImmediate(() => {
            this.emit(this._opcode === 9 ? "ping" : "pong", data);
            this._state = GET_INFO;
            this.startLoop(cb);
          });
        }
      }
      /**
       * Builds an error object.
       *
       * @param {function(new:Error|RangeError)} ErrorCtor The error constructor
       * @param {String} message The error message
       * @param {Boolean} prefix Specifies whether or not to add a default prefix to
       *     `message`
       * @param {Number} statusCode The status code
       * @param {String} errorCode The exposed error code
       * @return {(Error|RangeError)} The error
       * @private
       */
      createError(ErrorCtor, message, prefix, statusCode, errorCode) {
        this._loop = false;
        this._errored = true;
        const err = new ErrorCtor(
          prefix ? `Invalid WebSocket frame: ${message}` : message
        );
        Error.captureStackTrace(err, this.createError);
        err.code = errorCode;
        err[kStatusCode] = statusCode;
        return err;
      }
    };
    module2.exports = Receiver;
  }
});

// node_modules/ws/lib/sender.js
var require_sender = __commonJS({
  "node_modules/ws/lib/sender.js"(exports2, module2) {
    "use strict";
    var { Duplex } = require("stream");
    var { randomFillSync } = require("crypto");
    var {
      types: { isUint8Array }
    } = require("util");
    var PerMessageDeflate = require_permessage_deflate();
    var { EMPTY_BUFFER, kWebSocket, NOOP } = require_constants();
    var { isBlob, isValidStatusCode } = require_validation();
    var { mask: applyMask, toBuffer } = require_buffer_util();
    var kByteLength = /* @__PURE__ */ Symbol("kByteLength");
    var maskBuffer = Buffer.alloc(4);
    var RANDOM_POOL_SIZE = 8 * 1024;
    var randomPool;
    var randomPoolPointer = RANDOM_POOL_SIZE;
    var DEFAULT = 0;
    var DEFLATING = 1;
    var GET_BLOB_DATA = 2;
    var Sender = class _Sender {
      /**
       * Creates a Sender instance.
       *
       * @param {Duplex} socket The connection socket
       * @param {Object} [extensions] An object containing the negotiated extensions
       * @param {Function} [generateMask] The function used to generate the masking
       *     key
       */
      constructor(socket, extensions, generateMask) {
        this._extensions = extensions || {};
        if (generateMask) {
          this._generateMask = generateMask;
          this._maskBuffer = Buffer.alloc(4);
        }
        this._socket = socket;
        this._firstFragment = true;
        this._compress = false;
        this._bufferedBytes = 0;
        this._queue = [];
        this._state = DEFAULT;
        this.onerror = NOOP;
        this[kWebSocket] = void 0;
      }
      /**
       * Frames a piece of data according to the HyBi WebSocket protocol.
       *
       * @param {(Buffer|String)} data The data to frame
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @return {(Buffer|String)[]} The framed data
       * @public
       */
      static frame(data, options) {
        let mask;
        let merge = false;
        let offset = 2;
        let skipMasking = false;
        if (options.mask) {
          mask = options.maskBuffer || maskBuffer;
          if (options.generateMask) {
            options.generateMask(mask);
          } else {
            if (randomPoolPointer === RANDOM_POOL_SIZE) {
              if (randomPool === void 0) {
                randomPool = Buffer.alloc(RANDOM_POOL_SIZE);
              }
              randomFillSync(randomPool, 0, RANDOM_POOL_SIZE);
              randomPoolPointer = 0;
            }
            mask[0] = randomPool[randomPoolPointer++];
            mask[1] = randomPool[randomPoolPointer++];
            mask[2] = randomPool[randomPoolPointer++];
            mask[3] = randomPool[randomPoolPointer++];
          }
          skipMasking = (mask[0] | mask[1] | mask[2] | mask[3]) === 0;
          offset = 6;
        }
        let dataLength;
        if (typeof data === "string") {
          if ((!options.mask || skipMasking) && options[kByteLength] !== void 0) {
            dataLength = options[kByteLength];
          } else {
            data = Buffer.from(data);
            dataLength = data.length;
          }
        } else {
          dataLength = data.length;
          merge = options.mask && options.readOnly && !skipMasking;
        }
        let payloadLength = dataLength;
        if (dataLength >= 65536) {
          offset += 8;
          payloadLength = 127;
        } else if (dataLength > 125) {
          offset += 2;
          payloadLength = 126;
        }
        const target = Buffer.allocUnsafe(merge ? dataLength + offset : offset);
        target[0] = options.fin ? options.opcode | 128 : options.opcode;
        if (options.rsv1) target[0] |= 64;
        target[1] = payloadLength;
        if (payloadLength === 126) {
          target.writeUInt16BE(dataLength, 2);
        } else if (payloadLength === 127) {
          target[2] = target[3] = 0;
          target.writeUIntBE(dataLength, 4, 6);
        }
        if (!options.mask) {
          return dataLength ? [target, data] : [target];
        }
        target[1] |= 128;
        target[offset - 4] = mask[0];
        target[offset - 3] = mask[1];
        target[offset - 2] = mask[2];
        target[offset - 1] = mask[3];
        if (!dataLength) return [target];
        if (skipMasking) return [target, data];
        if (merge) {
          applyMask(data, mask, target, offset, dataLength);
          return [target];
        }
        applyMask(data, mask, data, 0, dataLength);
        return [target, data];
      }
      /**
       * Sends a close message to the other peer.
       *
       * @param {Number} [code] The status code component of the body
       * @param {(String|Buffer)} [data] The message component of the body
       * @param {Boolean} [mask=false] Specifies whether or not to mask the message
       * @param {Function} [cb] Callback
       * @public
       */
      close(code, data, mask, cb) {
        let buf;
        if (code === void 0) {
          buf = EMPTY_BUFFER;
        } else if (typeof code !== "number" || !isValidStatusCode(code)) {
          throw new TypeError("First argument must be a valid error code number");
        } else if (data === void 0 || !data.length) {
          buf = Buffer.allocUnsafe(2);
          buf.writeUInt16BE(code, 0);
        } else {
          const length = Buffer.byteLength(data);
          if (length > 123) {
            throw new RangeError("The message must not be greater than 123 bytes");
          }
          buf = Buffer.allocUnsafe(2 + length);
          buf.writeUInt16BE(code, 0);
          if (typeof data === "string") {
            buf.write(data, 2);
          } else if (isUint8Array(data)) {
            buf.set(data, 2);
          } else {
            throw new TypeError("Second argument must be a string or a Uint8Array");
          }
        }
        const options = {
          [kByteLength]: buf.length,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 8,
          readOnly: false,
          rsv1: false
        };
        if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, buf, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(buf, options), cb);
        }
      }
      /**
       * Sends a ping message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      ping(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 9,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a pong message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      pong(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 10,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a data message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Object} options Options object
       * @param {Boolean} [options.binary=false] Specifies whether `data` is binary
       *     or text
       * @param {Boolean} [options.compress=false] Specifies whether or not to
       *     compress `data`
       * @param {Boolean} [options.fin=false] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Function} [cb] Callback
       * @public
       */
      send(data, options, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate.extensionName];
        let opcode = options.binary ? 2 : 1;
        let rsv1 = options.compress;
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (this._firstFragment) {
          this._firstFragment = false;
          if (rsv1 && perMessageDeflate && perMessageDeflate.params[perMessageDeflate._isServer ? "server_no_context_takeover" : "client_no_context_takeover"]) {
            rsv1 = byteLength >= perMessageDeflate._threshold;
          }
          this._compress = rsv1;
        } else {
          rsv1 = false;
          opcode = 0;
        }
        if (options.fin) this._firstFragment = true;
        const opts = {
          [kByteLength]: byteLength,
          fin: options.fin,
          generateMask: this._generateMask,
          mask: options.mask,
          maskBuffer: this._maskBuffer,
          opcode,
          readOnly,
          rsv1
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, this._compress, opts, cb]);
          } else {
            this.getBlobData(data, this._compress, opts, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, this._compress, opts, cb]);
        } else {
          this.dispatch(data, this._compress, opts, cb);
        }
      }
      /**
       * Gets the contents of a blob as binary data.
       *
       * @param {Blob} blob The blob
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     the data
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      getBlobData(blob, compress, options, cb) {
        this._bufferedBytes += options[kByteLength];
        this._state = GET_BLOB_DATA;
        blob.arrayBuffer().then((arrayBuffer) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while the blob was being read"
            );
            process.nextTick(callCallbacks, this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          const data = toBuffer(arrayBuffer);
          if (!compress) {
            this._state = DEFAULT;
            this.sendFrame(_Sender.frame(data, options), cb);
            this.dequeue();
          } else {
            this.dispatch(data, compress, options, cb);
          }
        }).catch((err) => {
          process.nextTick(onError, this, err, cb);
        });
      }
      /**
       * Dispatches a message.
       *
       * @param {(Buffer|String)} data The message to send
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     `data`
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      dispatch(data, compress, options, cb) {
        if (!compress) {
          this.sendFrame(_Sender.frame(data, options), cb);
          return;
        }
        const perMessageDeflate = this._extensions[PerMessageDeflate.extensionName];
        this._bufferedBytes += options[kByteLength];
        this._state = DEFLATING;
        perMessageDeflate.compress(data, options.fin, (_, buf) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while data was being compressed"
            );
            callCallbacks(this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          this._state = DEFAULT;
          options.readOnly = false;
          this.sendFrame(_Sender.frame(buf, options), cb);
          this.dequeue();
        });
      }
      /**
       * Executes queued send operations.
       *
       * @private
       */
      dequeue() {
        while (this._state === DEFAULT && this._queue.length) {
          const params = this._queue.shift();
          this._bufferedBytes -= params[3][kByteLength];
          Reflect.apply(params[0], this, params.slice(1));
        }
      }
      /**
       * Enqueues a send operation.
       *
       * @param {Array} params Send operation parameters.
       * @private
       */
      enqueue(params) {
        this._bufferedBytes += params[3][kByteLength];
        this._queue.push(params);
      }
      /**
       * Sends a frame.
       *
       * @param {(Buffer | String)[]} list The frame to send
       * @param {Function} [cb] Callback
       * @private
       */
      sendFrame(list, cb) {
        if (list.length === 2) {
          this._socket.cork();
          this._socket.write(list[0]);
          this._socket.write(list[1], cb);
          this._socket.uncork();
        } else {
          this._socket.write(list[0], cb);
        }
      }
    };
    module2.exports = Sender;
    function callCallbacks(sender, err, cb) {
      if (typeof cb === "function") cb(err);
      for (let i = 0; i < sender._queue.length; i++) {
        const params = sender._queue[i];
        const callback = params[params.length - 1];
        if (typeof callback === "function") callback(err);
      }
    }
    function onError(sender, err, cb) {
      callCallbacks(sender, err, cb);
      sender.onerror(err);
    }
  }
});

// node_modules/ws/lib/event-target.js
var require_event_target = __commonJS({
  "node_modules/ws/lib/event-target.js"(exports2, module2) {
    "use strict";
    var { kForOnEventAttribute, kListener } = require_constants();
    var kCode = /* @__PURE__ */ Symbol("kCode");
    var kData = /* @__PURE__ */ Symbol("kData");
    var kError = /* @__PURE__ */ Symbol("kError");
    var kMessage = /* @__PURE__ */ Symbol("kMessage");
    var kReason = /* @__PURE__ */ Symbol("kReason");
    var kTarget = /* @__PURE__ */ Symbol("kTarget");
    var kType = /* @__PURE__ */ Symbol("kType");
    var kWasClean = /* @__PURE__ */ Symbol("kWasClean");
    var Event = class {
      /**
       * Create a new `Event`.
       *
       * @param {String} type The name of the event
       * @throws {TypeError} If the `type` argument is not specified
       */
      constructor(type) {
        this[kTarget] = null;
        this[kType] = type;
      }
      /**
       * @type {*}
       */
      get target() {
        return this[kTarget];
      }
      /**
       * @type {String}
       */
      get type() {
        return this[kType];
      }
    };
    Object.defineProperty(Event.prototype, "target", { enumerable: true });
    Object.defineProperty(Event.prototype, "type", { enumerable: true });
    var CloseEvent = class extends Event {
      /**
       * Create a new `CloseEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {Number} [options.code=0] The status code explaining why the
       *     connection was closed
       * @param {String} [options.reason=''] A human-readable string explaining why
       *     the connection was closed
       * @param {Boolean} [options.wasClean=false] Indicates whether or not the
       *     connection was cleanly closed
       */
      constructor(type, options = {}) {
        super(type);
        this[kCode] = options.code === void 0 ? 0 : options.code;
        this[kReason] = options.reason === void 0 ? "" : options.reason;
        this[kWasClean] = options.wasClean === void 0 ? false : options.wasClean;
      }
      /**
       * @type {Number}
       */
      get code() {
        return this[kCode];
      }
      /**
       * @type {String}
       */
      get reason() {
        return this[kReason];
      }
      /**
       * @type {Boolean}
       */
      get wasClean() {
        return this[kWasClean];
      }
    };
    Object.defineProperty(CloseEvent.prototype, "code", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "reason", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "wasClean", { enumerable: true });
    var ErrorEvent = class extends Event {
      /**
       * Create a new `ErrorEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.error=null] The error that generated this event
       * @param {String} [options.message=''] The error message
       */
      constructor(type, options = {}) {
        super(type);
        this[kError] = options.error === void 0 ? null : options.error;
        this[kMessage] = options.message === void 0 ? "" : options.message;
      }
      /**
       * @type {*}
       */
      get error() {
        return this[kError];
      }
      /**
       * @type {String}
       */
      get message() {
        return this[kMessage];
      }
    };
    Object.defineProperty(ErrorEvent.prototype, "error", { enumerable: true });
    Object.defineProperty(ErrorEvent.prototype, "message", { enumerable: true });
    var MessageEvent = class extends Event {
      /**
       * Create a new `MessageEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.data=null] The message content
       */
      constructor(type, options = {}) {
        super(type);
        this[kData] = options.data === void 0 ? null : options.data;
      }
      /**
       * @type {*}
       */
      get data() {
        return this[kData];
      }
    };
    Object.defineProperty(MessageEvent.prototype, "data", { enumerable: true });
    var EventTarget = {
      /**
       * Register an event listener.
       *
       * @param {String} type A string representing the event type to listen for
       * @param {(Function|Object)} handler The listener to add
       * @param {Object} [options] An options object specifies characteristics about
       *     the event listener
       * @param {Boolean} [options.once=false] A `Boolean` indicating that the
       *     listener should be invoked at most once after being added. If `true`,
       *     the listener would be automatically removed when invoked.
       * @public
       */
      addEventListener(type, handler, options = {}) {
        for (const listener of this.listeners(type)) {
          if (!options[kForOnEventAttribute] && listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            return;
          }
        }
        let wrapper;
        if (type === "message") {
          wrapper = function onMessage(data, isBinary) {
            const event = new MessageEvent("message", {
              data: isBinary ? data : data.toString()
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "close") {
          wrapper = function onClose(code, message) {
            const event = new CloseEvent("close", {
              code,
              reason: message.toString(),
              wasClean: this._closeFrameReceived && this._closeFrameSent
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "error") {
          wrapper = function onError(error) {
            const event = new ErrorEvent("error", {
              error,
              message: error.message
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "open") {
          wrapper = function onOpen() {
            const event = new Event("open");
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else {
          return;
        }
        wrapper[kForOnEventAttribute] = !!options[kForOnEventAttribute];
        wrapper[kListener] = handler;
        if (options.once) {
          this.once(type, wrapper);
        } else {
          this.on(type, wrapper);
        }
      },
      /**
       * Remove an event listener.
       *
       * @param {String} type A string representing the event type to remove
       * @param {(Function|Object)} handler The listener to remove
       * @public
       */
      removeEventListener(type, handler) {
        for (const listener of this.listeners(type)) {
          if (listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            this.removeListener(type, listener);
            break;
          }
        }
      }
    };
    module2.exports = {
      CloseEvent,
      ErrorEvent,
      Event,
      EventTarget,
      MessageEvent
    };
    function callListener(listener, thisArg, event) {
      if (typeof listener === "object" && listener.handleEvent) {
        listener.handleEvent.call(listener, event);
      } else {
        listener.call(thisArg, event);
      }
    }
  }
});

// node_modules/ws/lib/extension.js
var require_extension = __commonJS({
  "node_modules/ws/lib/extension.js"(exports2, module2) {
    "use strict";
    var { tokenChars } = require_validation();
    function push(dest, name, elem) {
      if (dest[name] === void 0) dest[name] = [elem];
      else dest[name].push(elem);
    }
    function parse(header) {
      const offers = /* @__PURE__ */ Object.create(null);
      let params = /* @__PURE__ */ Object.create(null);
      let mustUnescape = false;
      let isEscaping = false;
      let inQuotes = false;
      let extensionName;
      let paramName;
      let start = -1;
      let code = -1;
      let end = -1;
      let i = 0;
      for (; i < header.length; i++) {
        code = header.charCodeAt(i);
        if (extensionName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (i !== 0 && (code === 32 || code === 9)) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            const name = header.slice(start, end);
            if (code === 44) {
              push(offers, name, params);
              params = /* @__PURE__ */ Object.create(null);
            } else {
              extensionName = name;
            }
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else if (paramName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (code === 32 || code === 9) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            push(params, header.slice(start, end), true);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            start = end = -1;
          } else if (code === 61 && start !== -1 && end === -1) {
            paramName = header.slice(start, i);
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else {
          if (isEscaping) {
            if (tokenChars[code] !== 1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (start === -1) start = i;
            else if (!mustUnescape) mustUnescape = true;
            isEscaping = false;
          } else if (inQuotes) {
            if (tokenChars[code] === 1) {
              if (start === -1) start = i;
            } else if (code === 34 && start !== -1) {
              inQuotes = false;
              end = i;
            } else if (code === 92) {
              isEscaping = true;
            } else {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
          } else if (code === 34 && header.charCodeAt(i - 1) === 61) {
            inQuotes = true;
          } else if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (start !== -1 && (code === 32 || code === 9)) {
            if (end === -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            let value = header.slice(start, end);
            if (mustUnescape) {
              value = value.replace(/\\/g, "");
              mustUnescape = false;
            }
            push(params, paramName, value);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            paramName = void 0;
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        }
      }
      if (start === -1 || inQuotes || code === 32 || code === 9) {
        throw new SyntaxError("Unexpected end of input");
      }
      if (end === -1) end = i;
      const token = header.slice(start, end);
      if (extensionName === void 0) {
        push(offers, token, params);
      } else {
        if (paramName === void 0) {
          push(params, token, true);
        } else if (mustUnescape) {
          push(params, paramName, token.replace(/\\/g, ""));
        } else {
          push(params, paramName, token);
        }
        push(offers, extensionName, params);
      }
      return offers;
    }
    function format(extensions) {
      return Object.keys(extensions).map((extension) => {
        let configurations = extensions[extension];
        if (!Array.isArray(configurations)) configurations = [configurations];
        return configurations.map((params) => {
          return [extension].concat(
            Object.keys(params).map((k) => {
              let values = params[k];
              if (!Array.isArray(values)) values = [values];
              return values.map((v) => v === true ? k : `${k}=${v}`).join("; ");
            })
          ).join("; ");
        }).join(", ");
      }).join(", ");
    }
    module2.exports = { format, parse };
  }
});

// node_modules/ws/lib/websocket.js
var require_websocket = __commonJS({
  "node_modules/ws/lib/websocket.js"(exports2, module2) {
    "use strict";
    var EventEmitter = require("events");
    var https = require("https");
    var http2 = require("http");
    var net = require("net");
    var querystring = require("querystring");
    var tls = require("tls");
    var { randomBytes, createHash } = require("crypto");
    var { Duplex, Readable } = require("stream");
    var { URL: URL2 } = require("url");
    var PerMessageDeflate = require_permessage_deflate();
    var Receiver = require_receiver();
    var Sender = require_sender();
    var { isBlob } = require_validation();
    var {
      BINARY_TYPES,
      CLOSE_TIMEOUT,
      EMPTY_BUFFER,
      GUID,
      kForOnEventAttribute,
      kListener,
      kStatusCode,
      kWebSocket,
      NOOP
    } = require_constants();
    var {
      EventTarget: { addEventListener, removeEventListener }
    } = require_event_target();
    var { format, parse } = require_extension();
    var { toBuffer } = require_buffer_util();
    var kAborted = /* @__PURE__ */ Symbol("kAborted");
    var protocolVersions = [8, 13];
    var readyStates = ["CONNECTING", "OPEN", "CLOSING", "CLOSED"];
    var subprotocolRegex = /^[!#$%&'*+\-.0-9A-Z^_`|a-z~]+$/;
    var WebSocket2 = class _WebSocket extends EventEmitter {
      /**
       * Create a new `WebSocket`.
       *
       * @param {(String|URL)} address The URL to which to connect
       * @param {(String|String[])} [protocols] The subprotocols
       * @param {Object} [options] Connection options
       */
      constructor(address, protocols, options) {
        super();
        this._binaryType = BINARY_TYPES[0];
        this._closeCode = 1006;
        this._closeFrameReceived = false;
        this._closeFrameSent = false;
        this._closeMessage = EMPTY_BUFFER;
        this._closeTimer = null;
        this._errorEmitted = false;
        this._extensions = {};
        this._paused = false;
        this._protocol = "";
        this._readyState = _WebSocket.CONNECTING;
        this._receiver = null;
        this._sender = null;
        this._socket = null;
        if (address !== null) {
          this._bufferedAmount = 0;
          this._isServer = false;
          this._redirects = 0;
          if (protocols === void 0) {
            if (!options || options.protocols === void 0) {
              protocols = [];
            } else if (Array.isArray(options.protocols)) {
              protocols = options.protocols;
            } else {
              protocols = [options.protocols];
            }
          } else if (!Array.isArray(protocols)) {
            if (typeof protocols === "object" && protocols !== null) {
              options = protocols;
              if (options.protocols === void 0) {
                protocols = [];
              } else if (Array.isArray(options.protocols)) {
                protocols = options.protocols;
              } else {
                protocols = [options.protocols];
              }
            } else {
              protocols = [protocols];
            }
          }
          options = initAsClient(this, address, protocols, options);
        } else {
          this._isServer = true;
        }
        if (options.autoPong) {
          this._autoPong = true;
          this._autoPongComplete = () => autoPongComplete(this);
          this._pendingAutoPongs = 0;
          this._maxPendingAutoPongs = options.maxPendingAutoPongs | 0;
        }
        this._closeTimeout = options.closeTimeout;
      }
      /**
       * For historical reasons, the custom "nodebuffer" type is used by the default
       * instead of "blob".
       *
       * @type {String}
       */
      get binaryType() {
        return this._binaryType;
      }
      set binaryType(type) {
        if (!BINARY_TYPES.includes(type)) return;
        this._binaryType = type;
        if (this._receiver) this._receiver._binaryType = type;
      }
      /**
       * @type {Number}
       */
      get bufferedAmount() {
        if (!this._socket) return this._bufferedAmount;
        return this._socket._writableState.length + this._sender._bufferedBytes;
      }
      /**
       * @type {String}
       */
      get extensions() {
        return Object.keys(this._extensions).join();
      }
      /**
       * @type {Boolean}
       */
      get isPaused() {
        return this._paused;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onclose() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onerror() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onopen() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onmessage() {
        return null;
      }
      /**
       * @type {String}
       */
      get protocol() {
        return this._protocol;
      }
      /**
       * @type {Number}
       */
      get readyState() {
        return this._readyState;
      }
      /**
       * @type {String}
       */
      get url() {
        return this._url;
      }
      /**
       * Set up the socket and the internal resources.
       *
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Object} options Options object
       * @param {Boolean} [options.allowSynchronousEvents=false] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message size
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @private
       */
      setSocket(socket, head, options) {
        const receiver = new Receiver({
          allowSynchronousEvents: options.allowSynchronousEvents,
          binaryType: this.binaryType,
          extensions: this._extensions,
          isServer: this._isServer,
          maxBufferedChunks: options.maxBufferedChunks,
          maxFragments: options.maxFragments,
          maxPayload: options.maxPayload,
          skipUTF8Validation: options.skipUTF8Validation
        });
        const sender = new Sender(socket, this._extensions, options.generateMask);
        this._receiver = receiver;
        this._sender = sender;
        this._socket = socket;
        receiver[kWebSocket] = this;
        sender[kWebSocket] = this;
        socket[kWebSocket] = this;
        receiver.on("conclude", receiverOnConclude);
        receiver.on("drain", receiverOnDrain);
        receiver.on("error", receiverOnError);
        receiver.on("message", receiverOnMessage);
        receiver.on("ping", receiverOnPing);
        receiver.on("pong", receiverOnPong);
        sender.onerror = senderOnError;
        if (socket.setTimeout) socket.setTimeout(0);
        if (socket.setNoDelay) socket.setNoDelay();
        if (head.length > 0) socket.unshift(head);
        socket.on("close", socketOnClose);
        socket.on("data", socketOnData);
        socket.on("end", socketOnEnd);
        socket.on("error", socketOnError);
        this._readyState = _WebSocket.OPEN;
        this.emit("open");
      }
      /**
       * Emit the `'close'` event.
       *
       * @private
       */
      emitClose() {
        if (!this._socket) {
          this._readyState = _WebSocket.CLOSED;
          this.emit("close", this._closeCode, this._closeMessage);
          return;
        }
        if (this._extensions[PerMessageDeflate.extensionName]) {
          this._extensions[PerMessageDeflate.extensionName].cleanup();
        }
        this._receiver.removeAllListeners();
        this._readyState = _WebSocket.CLOSED;
        this.emit("close", this._closeCode, this._closeMessage);
      }
      /**
       * Start a closing handshake.
       *
       *          +----------+   +-----------+   +----------+
       *     - - -|ws.close()|-->|close frame|-->|ws.close()|- - -
       *    |     +----------+   +-----------+   +----------+     |
       *          +----------+   +-----------+         |
       * CLOSING  |ws.close()|<--|close frame|<--+-----+       CLOSING
       *          +----------+   +-----------+   |
       *    |           |                        |   +---+        |
       *                +------------------------+-->|fin| - - - -
       *    |         +---+                      |   +---+
       *     - - - - -|fin|<---------------------+
       *              +---+
       *
       * @param {Number} [code] Status code explaining why the connection is closing
       * @param {(String|Buffer)} [data] The reason why the connection is
       *     closing
       * @public
       */
      close(code, data) {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this.readyState === _WebSocket.CLOSING) {
          if (this._closeFrameSent && (this._closeFrameReceived || this._receiver._writableState.errorEmitted)) {
            this._socket.end();
          }
          return;
        }
        this._sender.close(code, data, !this._isServer, (err) => {
          if (err) return;
          this._closeFrameSent = true;
          if (this._closeFrameReceived || this._receiver._writableState.errorEmitted) {
            this._socket.end();
          }
        });
        this._readyState = _WebSocket.CLOSING;
        setCloseTimer(this);
      }
      /**
       * Pause the socket.
       *
       * @public
       */
      pause() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = true;
        this._socket.pause();
      }
      /**
       * Send a ping.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the ping is sent
       * @public
       */
      ping(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.ping(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Send a pong.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the pong is sent
       * @public
       */
      pong(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.pong(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Resume the socket.
       *
       * @public
       */
      resume() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = false;
        if (!this._receiver._writableState.needDrain) this._socket.resume();
      }
      /**
       * Send a data message.
       *
       * @param {*} data The message to send
       * @param {Object} [options] Options object
       * @param {Boolean} [options.binary] Specifies whether `data` is binary or
       *     text
       * @param {Boolean} [options.compress] Specifies whether or not to compress
       *     `data`
       * @param {Boolean} [options.fin=true] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when data is written out
       * @public
       */
      send(data, options, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof options === "function") {
          cb = options;
          options = {};
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        const opts = {
          binary: typeof data !== "string",
          mask: !this._isServer,
          compress: true,
          fin: true,
          ...options
        };
        if (!this._extensions[PerMessageDeflate.extensionName]) {
          opts.compress = false;
        }
        this._sender.send(data || EMPTY_BUFFER, opts, cb);
      }
      /**
       * Forcibly close the connection.
       *
       * @public
       */
      terminate() {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this._socket) {
          this._readyState = _WebSocket.CLOSING;
          this._socket.destroy();
        }
      }
    };
    Object.defineProperty(WebSocket2, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2.prototype, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2.prototype, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    [
      "binaryType",
      "bufferedAmount",
      "extensions",
      "isPaused",
      "protocol",
      "readyState",
      "url"
    ].forEach((property) => {
      Object.defineProperty(WebSocket2.prototype, property, { enumerable: true });
    });
    ["open", "error", "close", "message"].forEach((method) => {
      Object.defineProperty(WebSocket2.prototype, `on${method}`, {
        enumerable: true,
        get() {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) return listener[kListener];
          }
          return null;
        },
        set(handler) {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) {
              this.removeListener(method, listener);
              break;
            }
          }
          if (typeof handler !== "function") return;
          this.addEventListener(method, handler, {
            [kForOnEventAttribute]: true
          });
        }
      });
    });
    WebSocket2.prototype.addEventListener = addEventListener;
    WebSocket2.prototype.removeEventListener = removeEventListener;
    module2.exports = WebSocket2;
    function initAsClient(websocket, address, protocols, options) {
      const opts = {
        allowSynchronousEvents: true,
        autoPong: true,
        closeTimeout: CLOSE_TIMEOUT,
        protocolVersion: protocolVersions[1],
        maxBufferedChunks: 256 * 1024,
        maxFragments: 16 * 1024,
        maxPayload: 100 * 1024 * 1024,
        maxPendingAutoPongs: 60,
        skipUTF8Validation: false,
        perMessageDeflate: true,
        followRedirects: false,
        maxRedirects: 10,
        ...options,
        socketPath: void 0,
        hostname: void 0,
        protocol: void 0,
        protocols: void 0,
        timeout: void 0,
        method: "GET",
        host: void 0,
        path: void 0,
        port: void 0
      };
      if (!protocolVersions.includes(opts.protocolVersion)) {
        throw new RangeError(
          `Unsupported protocol version: ${opts.protocolVersion} (supported versions: ${protocolVersions.join(", ")})`
        );
      }
      let parsedUrl;
      if (address instanceof URL2) {
        parsedUrl = address;
      } else {
        try {
          parsedUrl = new URL2(address);
        } catch {
          throw new SyntaxError(`Invalid URL: ${address}`);
        }
      }
      if (parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:") {
        parsedUrl = new URL2(parsedUrl);
        parsedUrl.protocol = parsedUrl.protocol === "http:" ? "ws:" : "wss:";
      }
      websocket._url = parsedUrl.href;
      const isSecure = parsedUrl.protocol === "wss:";
      const isIpcUrl = parsedUrl.protocol === "ws+unix:";
      let invalidUrlMessage;
      if (parsedUrl.protocol !== "ws:" && !isSecure && !isIpcUrl) {
        invalidUrlMessage = `The URL's protocol must be one of "ws:", "wss:", "http:", "https:", or "ws+unix:"`;
      } else if (isIpcUrl && !parsedUrl.pathname) {
        invalidUrlMessage = "The URL's pathname is empty";
      } else if (parsedUrl.hash) {
        invalidUrlMessage = "The URL contains a fragment identifier";
      }
      if (invalidUrlMessage) {
        const err = new SyntaxError(invalidUrlMessage);
        if (websocket._redirects === 0) {
          throw err;
        } else {
          emitErrorAndClose(websocket, err);
          return;
        }
      }
      const defaultPort = isSecure ? 443 : 80;
      const key = randomBytes(16).toString("base64");
      const request = isSecure ? https.request : http2.request;
      const protocolSet = /* @__PURE__ */ new Set();
      let perMessageDeflate;
      opts.createConnection = opts.createConnection || (isSecure ? tlsConnect : netConnect);
      opts.defaultPort = opts.defaultPort || defaultPort;
      opts.port = parsedUrl.port || defaultPort;
      opts.host = parsedUrl.hostname.startsWith("[") ? parsedUrl.hostname.slice(1, -1) : parsedUrl.hostname;
      opts.headers = {
        ...opts.headers,
        "Sec-WebSocket-Version": opts.protocolVersion,
        "Sec-WebSocket-Key": key,
        Connection: "Upgrade",
        Upgrade: "websocket"
      };
      opts.path = parsedUrl.pathname + parsedUrl.search;
      opts.timeout = opts.handshakeTimeout;
      if (opts.perMessageDeflate) {
        perMessageDeflate = new PerMessageDeflate({
          ...opts.perMessageDeflate,
          isServer: false,
          maxPayload: opts.maxPayload
        });
        opts.headers["Sec-WebSocket-Extensions"] = format({
          [PerMessageDeflate.extensionName]: perMessageDeflate.offer()
        });
      }
      if (protocols.length) {
        for (const protocol of protocols) {
          if (typeof protocol !== "string" || !subprotocolRegex.test(protocol) || protocolSet.has(protocol)) {
            throw new SyntaxError(
              "An invalid or duplicated subprotocol was specified"
            );
          }
          protocolSet.add(protocol);
        }
        opts.headers["Sec-WebSocket-Protocol"] = protocols.join(",");
      }
      if (opts.origin) {
        if (opts.protocolVersion < 13) {
          opts.headers["Sec-WebSocket-Origin"] = opts.origin;
        } else {
          opts.headers.Origin = opts.origin;
        }
      }
      if (parsedUrl.username || parsedUrl.password) {
        const username = querystring.unescape(parsedUrl.username);
        const password = querystring.unescape(parsedUrl.password);
        opts.auth = `${username}:${password}`;
      }
      if (isIpcUrl) {
        const i = opts.path.indexOf(":");
        if (i === -1) {
          opts.socketPath = opts.path;
          opts.path = "";
        } else {
          opts.socketPath = opts.path.slice(0, i);
          opts.path = opts.path.slice(i + 1);
        }
      }
      let req;
      if (opts.followRedirects) {
        if (websocket._redirects === 0) {
          websocket._originalIpc = isIpcUrl;
          websocket._originalSecure = isSecure;
          websocket._originalHostOrSocketPath = isIpcUrl ? opts.socketPath : parsedUrl.host;
          const headers = options && options.headers;
          options = { ...options, headers: {} };
          if (headers) {
            for (const [key2, value] of Object.entries(headers)) {
              options.headers[key2.toLowerCase()] = value;
            }
          }
        } else if (websocket.listenerCount("redirect") === 0) {
          const isSameHost = isIpcUrl ? websocket._originalIpc ? opts.socketPath === websocket._originalHostOrSocketPath : false : websocket._originalIpc ? false : parsedUrl.host === websocket._originalHostOrSocketPath;
          if (!isSameHost || websocket._originalSecure && !isSecure) {
            delete opts.headers.authorization;
            delete opts.headers.cookie;
            if (!isSameHost) delete opts.headers.host;
            opts.auth = void 0;
          }
        }
        if (opts.auth && !options.headers.authorization) {
          options.headers.authorization = "Basic " + Buffer.from(opts.auth).toString("base64");
        }
        try {
          req = websocket._req = request(opts);
        } catch (err) {
          if (websocket._redirects === 0) throw err;
          emitErrorAndClose(websocket, err);
          return;
        }
        if (websocket._redirects) {
          websocket.emit("redirect", websocket.url, req);
        }
      } else {
        req = websocket._req = request(opts);
      }
      if (opts.timeout) {
        req.on("timeout", () => {
          abortHandshake(websocket, req, "Opening handshake has timed out");
        });
      }
      req.on("error", (err) => {
        if (req === null || req[kAborted]) return;
        req = websocket._req = null;
        emitErrorAndClose(websocket, err);
      });
      req.on("information", (info) => {
        if (req[kAborted]) return;
        abortHandshake(
          websocket,
          req,
          `Unexpected server response: ${info.statusCode}`
        );
      });
      req.on("response", (res) => {
        if (req[kAborted]) return;
        const location = res.headers.location;
        const statusCode = res.statusCode;
        if (location && opts.followRedirects && statusCode >= 300 && statusCode < 400) {
          if (++websocket._redirects > opts.maxRedirects) {
            abortHandshake(websocket, req, "Maximum redirects exceeded");
            return;
          }
          req.abort();
          let addr;
          try {
            addr = new URL2(location, address);
          } catch (e) {
            const err = new SyntaxError(`Invalid URL: ${location}`);
            emitErrorAndClose(websocket, err);
            return;
          }
          initAsClient(websocket, addr, protocols, options);
        } else if (!websocket.emit("unexpected-response", req, res)) {
          abortHandshake(
            websocket,
            req,
            `Unexpected server response: ${res.statusCode}`
          );
        }
      });
      req.on("upgrade", (res, socket, head) => {
        if (req[kAborted]) return;
        websocket.emit("upgrade", res);
        if (websocket.readyState !== WebSocket2.CONNECTING) return;
        req = websocket._req = null;
        const upgrade = res.headers.upgrade;
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          abortHandshake(websocket, socket, "Invalid Upgrade header");
          return;
        }
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        if (res.headers["sec-websocket-accept"] !== digest) {
          abortHandshake(websocket, socket, "Invalid Sec-WebSocket-Accept header");
          return;
        }
        const serverProt = res.headers["sec-websocket-protocol"];
        let protError;
        if (serverProt !== void 0) {
          if (!protocolSet.size) {
            protError = "Server sent a subprotocol but none was requested";
          } else if (!protocolSet.has(serverProt)) {
            protError = "Server sent an invalid subprotocol";
          }
        } else if (protocolSet.size) {
          protError = "Server sent no subprotocol";
        }
        if (protError) {
          abortHandshake(websocket, socket, protError);
          return;
        }
        if (serverProt) websocket._protocol = serverProt;
        const secWebSocketExtensions = res.headers["sec-websocket-extensions"];
        if (secWebSocketExtensions !== void 0) {
          if (!perMessageDeflate) {
            const message = "Server sent a Sec-WebSocket-Extensions header but no extension was requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          let extensions;
          try {
            extensions = parse(secWebSocketExtensions);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          const extensionNames = Object.keys(extensions);
          if (extensionNames.length !== 1 || extensionNames[0] !== PerMessageDeflate.extensionName) {
            const message = "Server indicated an extension that was not requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          try {
            perMessageDeflate.accept(extensions[PerMessageDeflate.extensionName]);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          websocket._extensions[PerMessageDeflate.extensionName] = perMessageDeflate;
        }
        websocket.setSocket(socket, head, {
          allowSynchronousEvents: opts.allowSynchronousEvents,
          generateMask: opts.generateMask,
          maxBufferedChunks: opts.maxBufferedChunks,
          maxFragments: opts.maxFragments,
          maxPayload: opts.maxPayload,
          skipUTF8Validation: opts.skipUTF8Validation
        });
      });
      if (opts.finishRequest) {
        opts.finishRequest(req, websocket);
      } else {
        req.end();
      }
      return opts;
    }
    function emitErrorAndClose(websocket, err) {
      websocket._readyState = WebSocket2.CLOSING;
      websocket._errorEmitted = true;
      websocket.emit("error", err);
      websocket.emitClose();
    }
    function netConnect(options) {
      options.path = options.socketPath;
      return net.connect(options);
    }
    function tlsConnect(options) {
      options.path = void 0;
      if (!options.servername && options.servername !== "") {
        options.servername = net.isIP(options.host) ? "" : options.host;
      }
      return tls.connect(options);
    }
    function abortHandshake(websocket, stream, message) {
      websocket._readyState = WebSocket2.CLOSING;
      const err = new Error(message);
      Error.captureStackTrace(err, abortHandshake);
      if (stream.setHeader) {
        stream[kAborted] = true;
        stream.abort();
        if (stream.socket && !stream.socket.destroyed) {
          stream.socket.destroy();
        }
        process.nextTick(emitErrorAndClose, websocket, err);
      } else {
        stream.destroy(err);
        stream.once("error", websocket.emit.bind(websocket, "error"));
        stream.once("close", websocket.emitClose.bind(websocket));
      }
    }
    function sendAfterClose(websocket, data, cb) {
      if (data) {
        const length = isBlob(data) ? data.size : toBuffer(data).length;
        if (websocket._socket) websocket._sender._bufferedBytes += length;
        else websocket._bufferedAmount += length;
      }
      if (cb) {
        const err = new Error(
          `WebSocket is not open: readyState ${websocket.readyState} (${readyStates[websocket.readyState]})`
        );
        process.nextTick(cb, err);
      }
    }
    function receiverOnConclude(code, reason) {
      const websocket = this[kWebSocket];
      websocket._closeFrameReceived = true;
      websocket._closeCode = code;
      if (reason.length === 0) {
        websocket._closeMessage = EMPTY_BUFFER;
      } else {
        websocket._closeMessage = Buffer.allocUnsafeSlow(reason.length);
        websocket._closeMessage.set(reason);
      }
      if (websocket._socket[kWebSocket] === void 0) return;
      websocket._socket.removeListener("data", socketOnData);
      process.nextTick(resume, websocket._socket);
      if (code === 1005) websocket.close();
      else websocket.close(code, reason);
    }
    function receiverOnDrain() {
      const websocket = this[kWebSocket];
      if (!websocket.isPaused) websocket._socket.resume();
    }
    function receiverOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket._socket[kWebSocket] !== void 0) {
        websocket._socket.removeListener("data", socketOnData);
        process.nextTick(resume, websocket._socket);
        websocket.close(err[kStatusCode]);
      }
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function receiverOnFinish() {
      this[kWebSocket].emitClose();
    }
    function receiverOnMessage(data, isBinary) {
      this[kWebSocket].emit("message", data, isBinary);
    }
    function receiverOnPing(data) {
      const websocket = this[kWebSocket];
      if (websocket._autoPong && websocket.readyState === WebSocket2.OPEN) {
        if (websocket._maxPendingAutoPongs > 0 && websocket._pendingAutoPongs >= websocket._maxPendingAutoPongs) {
          websocket.terminate();
        } else {
          websocket._pendingAutoPongs++;
          websocket.pong(data, !this._isServer, websocket._autoPongComplete);
        }
      }
      websocket.emit("ping", data);
    }
    function autoPongComplete(websocket) {
      websocket._pendingAutoPongs--;
    }
    function receiverOnPong(data) {
      this[kWebSocket].emit("pong", data);
    }
    function resume(stream) {
      stream.resume();
    }
    function senderOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket.readyState === WebSocket2.CLOSED) return;
      if (websocket.readyState === WebSocket2.OPEN) {
        websocket._readyState = WebSocket2.CLOSING;
        setCloseTimer(websocket);
      }
      this._socket.end();
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function setCloseTimer(websocket) {
      websocket._closeTimer = setTimeout(
        websocket._socket.destroy.bind(websocket._socket),
        websocket._closeTimeout
      );
    }
    function socketOnClose() {
      const websocket = this[kWebSocket];
      this.removeListener("close", socketOnClose);
      this.removeListener("data", socketOnData);
      this.removeListener("end", socketOnEnd);
      websocket._readyState = WebSocket2.CLOSING;
      if (!this._readableState.endEmitted && !websocket._closeFrameReceived && !websocket._receiver._writableState.errorEmitted && this._readableState.length !== 0) {
        const chunk = this.read(this._readableState.length);
        websocket._receiver.write(chunk);
      }
      websocket._receiver.end();
      this[kWebSocket] = void 0;
      clearTimeout(websocket._closeTimer);
      if (websocket._receiver._writableState.finished || websocket._receiver._writableState.errorEmitted) {
        websocket.emitClose();
      } else {
        websocket._receiver.on("error", receiverOnFinish);
        websocket._receiver.on("finish", receiverOnFinish);
      }
    }
    function socketOnData(chunk) {
      if (!this[kWebSocket]._receiver.write(chunk)) {
        this.pause();
      }
    }
    function socketOnEnd() {
      const websocket = this[kWebSocket];
      websocket._readyState = WebSocket2.CLOSING;
      websocket._receiver.end();
      this.end();
    }
    function socketOnError() {
      const websocket = this[kWebSocket];
      this.removeListener("error", socketOnError);
      this.on("error", NOOP);
      if (websocket) {
        websocket._readyState = WebSocket2.CLOSING;
        this.destroy();
      }
    }
  }
});

// node_modules/ws/lib/stream.js
var require_stream = __commonJS({
  "node_modules/ws/lib/stream.js"(exports2, module2) {
    "use strict";
    var WebSocket2 = require_websocket();
    var { Duplex } = require("stream");
    function emitClose(stream) {
      stream.emit("close");
    }
    function duplexOnEnd() {
      if (!this.destroyed && this._writableState.finished) {
        this.destroy();
      }
    }
    function duplexOnError(err) {
      this.removeListener("error", duplexOnError);
      this.destroy();
      if (this.listenerCount("error") === 0) {
        this.emit("error", err);
      }
    }
    function createWebSocketStream(ws, options) {
      let terminateOnDestroy = true;
      const duplex = new Duplex({
        ...options,
        autoDestroy: false,
        emitClose: false,
        objectMode: false,
        writableObjectMode: false
      });
      ws.on("message", function message(msg, isBinary) {
        const data = !isBinary && duplex._readableState.objectMode ? msg.toString() : msg;
        if (!duplex.push(data)) ws.pause();
      });
      ws.once("error", function error(err) {
        if (duplex.destroyed) return;
        terminateOnDestroy = false;
        duplex.destroy(err);
      });
      ws.once("close", function close() {
        if (duplex.destroyed) return;
        duplex.push(null);
      });
      duplex._destroy = function(err, callback) {
        if (ws.readyState === ws.CLOSED) {
          callback(err);
          process.nextTick(emitClose, duplex);
          return;
        }
        let called = false;
        ws.once("error", function error(err2) {
          called = true;
          callback(err2);
        });
        ws.once("close", function close() {
          if (!called) callback(err);
          process.nextTick(emitClose, duplex);
        });
        if (terminateOnDestroy) ws.terminate();
      };
      duplex._final = function(callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._final(callback);
          });
          return;
        }
        if (ws._socket === null) return;
        if (ws._socket._writableState.finished) {
          callback();
          if (duplex._readableState.endEmitted) duplex.destroy();
        } else {
          ws._socket.once("finish", function finish() {
            callback();
          });
          ws.close();
        }
      };
      duplex._read = function() {
        if (ws.isPaused) ws.resume();
      };
      duplex._write = function(chunk, encoding, callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._write(chunk, encoding, callback);
          });
          return;
        }
        ws.send(chunk, callback);
      };
      duplex.on("end", duplexOnEnd);
      duplex.on("error", duplexOnError);
      return duplex;
    }
    module2.exports = createWebSocketStream;
  }
});

// node_modules/ws/lib/subprotocol.js
var require_subprotocol = __commonJS({
  "node_modules/ws/lib/subprotocol.js"(exports2, module2) {
    "use strict";
    var { tokenChars } = require_validation();
    function parse(header) {
      const protocols = /* @__PURE__ */ new Set();
      let start = -1;
      let end = -1;
      let i = 0;
      for (i; i < header.length; i++) {
        const code = header.charCodeAt(i);
        if (end === -1 && tokenChars[code] === 1) {
          if (start === -1) start = i;
        } else if (i !== 0 && (code === 32 || code === 9)) {
          if (end === -1 && start !== -1) end = i;
        } else if (code === 44) {
          if (start === -1) {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
          if (end === -1) end = i;
          const protocol2 = header.slice(start, end);
          if (protocols.has(protocol2)) {
            throw new SyntaxError(`The "${protocol2}" subprotocol is duplicated`);
          }
          protocols.add(protocol2);
          start = end = -1;
        } else {
          throw new SyntaxError(`Unexpected character at index ${i}`);
        }
      }
      if (start === -1 || end !== -1) {
        throw new SyntaxError("Unexpected end of input");
      }
      const protocol = header.slice(start, i);
      if (protocols.has(protocol)) {
        throw new SyntaxError(`The "${protocol}" subprotocol is duplicated`);
      }
      protocols.add(protocol);
      return protocols;
    }
    module2.exports = { parse };
  }
});

// node_modules/ws/lib/websocket-server.js
var require_websocket_server = __commonJS({
  "node_modules/ws/lib/websocket-server.js"(exports2, module2) {
    "use strict";
    var EventEmitter = require("events");
    var http2 = require("http");
    var { Duplex } = require("stream");
    var { createHash } = require("crypto");
    var extension = require_extension();
    var PerMessageDeflate = require_permessage_deflate();
    var subprotocol = require_subprotocol();
    var WebSocket2 = require_websocket();
    var { CLOSE_TIMEOUT, GUID, kWebSocket } = require_constants();
    var keyRegex = /^[+/0-9A-Za-z]{22}==$/;
    var RUNNING = 0;
    var CLOSING = 1;
    var CLOSED = 2;
    var WebSocketServer = class extends EventEmitter {
      /**
       * Create a `WebSocketServer` instance.
       *
       * @param {Object} options Configuration options
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Boolean} [options.autoPong=true] Specifies whether or not to
       *     automatically send a pong in response to a ping
       * @param {Number} [options.backlog=511] The maximum length of the queue of
       *     pending connections
       * @param {Boolean} [options.clientTracking=true] Specifies whether or not to
       *     track clients
       * @param {Number} [options.closeTimeout=30000] Duration in milliseconds to
       *     wait for the closing handshake to finish after `websocket.close()` is
       *     called
       * @param {Function} [options.handleProtocols] A hook to handle protocols
       * @param {String} [options.host] The hostname where to bind the server
       * @param {Number} [options.maxBufferedChunks=262144] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=16384] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=104857600] The maximum allowed message
       *     size
       * @param {Number} [options.maxPendingAutoPongs=60] The maximum number of
       *     pending automatic pongs
       * @param {Boolean} [options.noServer=false] Enable no server mode
       * @param {String} [options.path] Accept only connections matching this path
       * @param {(Boolean|Object)} [options.perMessageDeflate=false] Enable/disable
       *     permessage-deflate
       * @param {Number} [options.port] The port where to bind the server
       * @param {(http.Server|https.Server)} [options.server] A pre-created HTTP/S
       *     server to use
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @param {Function} [options.verifyClient] A hook to reject connections
       * @param {Function} [options.WebSocket=WebSocket] Specifies the `WebSocket`
       *     class to use. It must be the `WebSocket` class or class that extends it
       * @param {Function} [callback] A listener for the `listening` event
       */
      constructor(options, callback) {
        super();
        options = {
          allowSynchronousEvents: true,
          autoPong: true,
          maxBufferedChunks: 256 * 1024,
          maxFragments: 16 * 1024,
          maxPayload: 100 * 1024 * 1024,
          maxPendingAutoPongs: 60,
          skipUTF8Validation: false,
          perMessageDeflate: false,
          handleProtocols: null,
          clientTracking: true,
          closeTimeout: CLOSE_TIMEOUT,
          verifyClient: null,
          noServer: false,
          backlog: null,
          // use default (511 as implemented in net.js)
          server: null,
          host: null,
          path: null,
          port: null,
          WebSocket: WebSocket2,
          ...options
        };
        if (options.port == null && !options.server && !options.noServer || options.port != null && (options.server || options.noServer) || options.server && options.noServer) {
          throw new TypeError(
            'One and only one of the "port", "server", or "noServer" options must be specified'
          );
        }
        if (options.port != null) {
          this._server = http2.createServer((req, res) => {
            const body = http2.STATUS_CODES[426];
            res.writeHead(426, {
              Connection: "Upgrade",
              "Content-Length": body.length,
              "Content-Type": "text/plain",
              Upgrade: "websocket"
            });
            res.end(body);
          });
          this._server.listen(
            options.port,
            options.host,
            options.backlog,
            callback
          );
        } else if (options.server) {
          this._server = options.server;
        }
        if (this._server) {
          const emitConnection = this.emit.bind(this, "connection");
          this._removeListeners = addListeners(this._server, {
            listening: this.emit.bind(this, "listening"),
            error: this.emit.bind(this, "error"),
            upgrade: (req, socket, head) => {
              this.handleUpgrade(req, socket, head, emitConnection);
            }
          });
        }
        if (options.perMessageDeflate === true) options.perMessageDeflate = {};
        if (options.clientTracking) {
          this.clients = /* @__PURE__ */ new Set();
          this._shouldEmitClose = false;
        }
        this.options = options;
        this._state = RUNNING;
      }
      /**
       * Returns the bound address, the address family name, and port of the server
       * as reported by the operating system if listening on an IP socket.
       * If the server is listening on a pipe or UNIX domain socket, the name is
       * returned as a string.
       *
       * @return {(Object|String|null)} The address of the server
       * @public
       */
      address() {
        if (this.options.noServer) {
          throw new Error('The server is operating in "noServer" mode');
        }
        if (!this._server) return null;
        return this._server.address();
      }
      /**
       * Stop the server from accepting new connections and emit the `'close'` event
       * when all existing connections are closed.
       *
       * @param {Function} [cb] A one-time listener for the `'close'` event
       * @public
       */
      close(cb) {
        if (this._state === CLOSED) {
          if (cb) {
            this.once("close", () => {
              cb(new Error("The server is not running"));
            });
          }
          process.nextTick(emitClose, this);
          return;
        }
        if (cb) this.once("close", cb);
        if (this._state === CLOSING) return;
        this._state = CLOSING;
        if (this.options.noServer || this.options.server) {
          if (this._server) {
            this._removeListeners();
            this._removeListeners = this._server = null;
          }
          if (this.clients) {
            if (!this.clients.size) {
              process.nextTick(emitClose, this);
            } else {
              this._shouldEmitClose = true;
            }
          } else {
            process.nextTick(emitClose, this);
          }
        } else {
          const server = this._server;
          this._removeListeners();
          this._removeListeners = this._server = null;
          server.close(() => {
            emitClose(this);
          });
        }
      }
      /**
       * See if a given request should be handled by this server instance.
       *
       * @param {http.IncomingMessage} req Request object to inspect
       * @return {Boolean} `true` if the request is valid, else `false`
       * @public
       */
      shouldHandle(req) {
        if (this.options.path) {
          const index = req.url.indexOf("?");
          const pathname = index !== -1 ? req.url.slice(0, index) : req.url;
          if (pathname !== this.options.path) return false;
        }
        return true;
      }
      /**
       * Handle a HTTP Upgrade request.
       *
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @public
       */
      handleUpgrade(req, socket, head, cb) {
        socket.on("error", socketOnError);
        const key = req.headers["sec-websocket-key"];
        const upgrade = req.headers.upgrade;
        const version = req.headers["sec-websocket-version"];
        if (req.method !== "GET") {
          const message = "Invalid HTTP method";
          abortHandshakeOrEmitwsClientError(this, req, socket, 405, message, {
            Allow: "GET"
          });
          return;
        }
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          const message = "Invalid Upgrade header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (key === void 0 || !keyRegex.test(key)) {
          const message = "Missing or invalid Sec-WebSocket-Key header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (version !== "13" && version !== "8") {
          const message = "Missing or invalid Sec-WebSocket-Version header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message, {
            "Sec-WebSocket-Version": "13, 8"
          });
          return;
        }
        if (!this.shouldHandle(req)) {
          abortHandshake(socket, 400);
          return;
        }
        const secWebSocketProtocol = req.headers["sec-websocket-protocol"];
        let protocols = /* @__PURE__ */ new Set();
        if (secWebSocketProtocol !== void 0) {
          try {
            protocols = subprotocol.parse(secWebSocketProtocol);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Protocol header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        const secWebSocketExtensions = req.headers["sec-websocket-extensions"];
        const extensions = {};
        if (this.options.perMessageDeflate && secWebSocketExtensions !== void 0) {
          const perMessageDeflate = new PerMessageDeflate({
            ...this.options.perMessageDeflate,
            isServer: true,
            maxPayload: this.options.maxPayload
          });
          try {
            const offers = extension.parse(secWebSocketExtensions);
            if (offers[PerMessageDeflate.extensionName]) {
              perMessageDeflate.accept(offers[PerMessageDeflate.extensionName]);
              extensions[PerMessageDeflate.extensionName] = perMessageDeflate;
            }
          } catch (err) {
            const message = "Invalid or unacceptable Sec-WebSocket-Extensions header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        if (this.options.verifyClient) {
          const info = {
            origin: req.headers[`${version === "8" ? "sec-websocket-origin" : "origin"}`],
            secure: !!(req.socket.authorized || req.socket.encrypted),
            req
          };
          if (this.options.verifyClient.length === 2) {
            this.options.verifyClient(info, (verified, code, message, headers) => {
              if (!verified) {
                return abortHandshake(socket, code || 401, message, headers);
              }
              this.completeUpgrade(
                extensions,
                key,
                protocols,
                req,
                socket,
                head,
                cb
              );
            });
            return;
          }
          if (!this.options.verifyClient(info)) return abortHandshake(socket, 401);
        }
        this.completeUpgrade(extensions, key, protocols, req, socket, head, cb);
      }
      /**
       * Upgrade the connection to WebSocket.
       *
       * @param {Object} extensions The accepted extensions
       * @param {String} key The value of the `Sec-WebSocket-Key` header
       * @param {Set} protocols The subprotocols
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @throws {Error} If called more than once with the same socket
       * @private
       */
      completeUpgrade(extensions, key, protocols, req, socket, head, cb) {
        if (!socket.readable || !socket.writable) return socket.destroy();
        if (socket[kWebSocket]) {
          throw new Error(
            "server.handleUpgrade() was called more than once with the same socket, possibly due to a misconfiguration"
          );
        }
        if (this._state > RUNNING) return abortHandshake(socket, 503);
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        const headers = [
          "HTTP/1.1 101 Switching Protocols",
          "Upgrade: websocket",
          "Connection: Upgrade",
          `Sec-WebSocket-Accept: ${digest}`
        ];
        const ws = new this.options.WebSocket(null, void 0, this.options);
        if (protocols.size) {
          const protocol = this.options.handleProtocols ? this.options.handleProtocols(protocols, req) : protocols.values().next().value;
          if (protocol) {
            headers.push(`Sec-WebSocket-Protocol: ${protocol}`);
            ws._protocol = protocol;
          }
        }
        if (extensions[PerMessageDeflate.extensionName]) {
          const params = extensions[PerMessageDeflate.extensionName].params;
          const value = extension.format({
            [PerMessageDeflate.extensionName]: [params]
          });
          headers.push(`Sec-WebSocket-Extensions: ${value}`);
          ws._extensions = extensions;
        }
        this.emit("headers", headers, req);
        socket.write(headers.concat("\r\n").join("\r\n"));
        socket.removeListener("error", socketOnError);
        ws.setSocket(socket, head, {
          allowSynchronousEvents: this.options.allowSynchronousEvents,
          maxBufferedChunks: this.options.maxBufferedChunks,
          maxFragments: this.options.maxFragments,
          maxPayload: this.options.maxPayload,
          skipUTF8Validation: this.options.skipUTF8Validation
        });
        if (this.clients) {
          this.clients.add(ws);
          ws.on("close", () => {
            this.clients.delete(ws);
            if (this._shouldEmitClose && !this.clients.size) {
              process.nextTick(emitClose, this);
            }
          });
        }
        cb(ws, req);
      }
    };
    module2.exports = WebSocketServer;
    function addListeners(server, map) {
      for (const event of Object.keys(map)) server.on(event, map[event]);
      return function removeListeners() {
        for (const event of Object.keys(map)) {
          server.removeListener(event, map[event]);
        }
      };
    }
    function emitClose(server) {
      server._state = CLOSED;
      server.emit("close");
    }
    function socketOnError() {
      this.destroy();
    }
    function abortHandshake(socket, code, message, headers) {
      message = message || http2.STATUS_CODES[code];
      headers = {
        Connection: "close",
        "Content-Type": "text/html",
        "Content-Length": Buffer.byteLength(message),
        ...headers
      };
      socket.once("finish", socket.destroy);
      socket.end(
        `HTTP/1.1 ${code} ${http2.STATUS_CODES[code]}\r
` + Object.keys(headers).map((h) => `${h}: ${headers[h]}`).join("\r\n") + "\r\n\r\n" + message
      );
    }
    function abortHandshakeOrEmitwsClientError(server, req, socket, code, message, headers) {
      if (server.listenerCount("wsClientError")) {
        const err = new Error(message);
        Error.captureStackTrace(err, abortHandshakeOrEmitwsClientError);
        server.emit("wsClientError", err, socket, req);
      } else {
        abortHandshake(socket, code, message, headers);
      }
    }
  }
});

// node_modules/ws/index.js
var require_ws = __commonJS({
  "node_modules/ws/index.js"(exports2, module2) {
    "use strict";
    var createWebSocketStream = require_stream();
    var extension = require_extension();
    var PerMessageDeflate = require_permessage_deflate();
    var Receiver = require_receiver();
    var Sender = require_sender();
    var subprotocol = require_subprotocol();
    var WebSocket2 = require_websocket();
    var WebSocketServer = require_websocket_server();
    WebSocket2.createWebSocketStream = createWebSocketStream;
    WebSocket2.extension = extension;
    WebSocket2.PerMessageDeflate = PerMessageDeflate;
    WebSocket2.Receiver = Receiver;
    WebSocket2.Sender = Sender;
    WebSocket2.Server = WebSocketServer;
    WebSocket2.subprotocol = subprotocol;
    WebSocket2.WebSocket = WebSocket2;
    WebSocket2.WebSocketServer = WebSocketServer;
    module2.exports = WebSocket2;
  }
});

// lib/platform.js
var require_platform = __commonJS({
  "lib/platform.js"(exports2, module2) {
    var os2 = require("os");
    var DEBUG = process.env.WEBDECK_DEBUG === "1";
    function envPort2(name, fallback) {
      const value = Number(process.env[name]);
      return Number.isInteger(value) && value >= 1 && value <= 65535 ? value : fallback;
    }
    function stamp() {
      return (/* @__PURE__ */ new Date()).toISOString();
    }
    function log2(...parts) {
      console.log(`[${stamp()}] [webdeck]`, ...parts);
    }
    function vlog2(...parts) {
      if (DEBUG) log2(...parts);
    }
    function errorMessage2(err) {
      return err && err.message ? err.message : String(err);
    }
    var QR = (() => {
      const SIZE = 29;
      const DATA_CODEWORDS = 44;
      const EC_CODEWORDS = 26;
      const MAX_BYTES = 42;
      const EXP = new Uint8Array(512);
      const LOG = new Uint8Array(256);
      (function initGalois() {
        let x = 1;
        for (let i = 0; i < 255; i++) {
          EXP[i] = x;
          LOG[x] = i;
          x <<= 1;
          if (x & 256) x ^= 285;
        }
        for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
      })();
      function gfMul(a, b) {
        return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
      }
      const GENERATOR = (function buildGenerator() {
        let g = [1];
        for (let i = 0; i < EC_CODEWORDS; i++) {
          const next = new Array(g.length + 1).fill(0);
          for (let j = 0; j < g.length; j++) {
            next[j] ^= g[j];
            next[j + 1] ^= gfMul(g[j], EXP[i]);
          }
          g = next;
        }
        return g;
      })();
      function encodeData(bytes) {
        if (bytes.length > MAX_BYTES) throw new Error(`QR payload too long (${bytes.length} > ${MAX_BYTES})`);
        const bits = [];
        const pushBits = (value, length) => {
          for (let i = length - 1; i >= 0; i--) bits.push(value >>> i & 1);
        };
        pushBits(4, 4);
        pushBits(bytes.length, 8);
        for (const b of bytes) pushBits(b, 8);
        const capacityBits = DATA_CODEWORDS * 8;
        for (let i = 0; i < 4 && bits.length < capacityBits; i++) bits.push(0);
        while (bits.length % 8 !== 0) bits.push(0);
        const data = [];
        for (let i = 0; i < bits.length; i += 8) {
          let value = 0;
          for (let j = 0; j < 8; j++) value = value << 1 | bits[i + j];
          data.push(value);
        }
        let padIndex = 0;
        while (data.length < DATA_CODEWORDS) data.push(padIndex++ % 2 === 0 ? 236 : 17);
        return data;
      }
      function reedSolomon(data) {
        const remainder = new Uint8Array(EC_CODEWORDS);
        for (const byte of data) {
          const factor = byte ^ remainder[0];
          remainder.copyWithin(0, 1);
          remainder[EC_CODEWORDS - 1] = 0;
          if (factor !== 0) {
            for (let i = 0; i < EC_CODEWORDS; i++) remainder[i] ^= gfMul(GENERATOR[i + 1], factor);
          }
        }
        return Array.from(remainder);
      }
      function formatBits(mask) {
        const data = 0 << 3 | mask;
        let rem = data;
        for (let i = 0; i < 10; i++) rem = rem << 1 ^ (rem >>> 9) * 1335;
        return (data << 10 | rem) ^ 21522;
      }
      const ALIGN_CENTERS = [6, 22];
      function createBaseMatrix() {
        const m = Array.from({ length: SIZE }, () => new Uint8Array(SIZE));
        const fixed = Array.from({ length: SIZE }, () => new Uint8Array(SIZE));
        const setFixed = (r, c, dark) => {
          if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) return;
          m[r][c] = dark ? 1 : 0;
          fixed[r][c] = 1;
        };
        for (const [fr, fc] of [[0, 0], [0, SIZE - 7], [SIZE - 7, 0]]) {
          for (let r = fr - 1; r <= fr + 7; r++) {
            for (let c = fc - 1; c <= fc + 7; c++) {
              const dr = r - fr;
              const dc = c - fc;
              const inside = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
              let dark = false;
              if (inside) {
                const ring = dr === 0 || dr === 6 || dc === 0 || dc === 6;
                const core = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
                dark = ring || core;
              }
              setFixed(r, c, dark);
            }
          }
        }
        for (let i = 8; i <= SIZE - 9; i++) {
          setFixed(6, i, i % 2 === 0);
          setFixed(i, 6, i % 2 === 0);
        }
        for (const r of ALIGN_CENTERS) {
          for (const c of ALIGN_CENTERS) {
            if (r === 6 && c === 6 || r === 6 && c === SIZE - 7 || r === SIZE - 7 && c === 6) continue;
            for (let dr = -2; dr <= 2; dr++) {
              for (let dc = -2; dc <= 2; dc++) {
                setFixed(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
              }
            }
          }
        }
        return { m, fixed, setFixed };
      }
      function drawFormat(m, mask) {
        const bits = formatBits(mask);
        for (let i = 0; i < 15; i++) {
          const bit = bits >>> i & 1;
          if (i < 6) m[i][8] = bit;
          else if (i < 8) m[i + 1][8] = bit;
          else m[SIZE - 15 + i][8] = bit;
          if (i < 8) m[8][SIZE - i - 1] = bit;
          else if (i < 9) m[8][15 - i] = bit;
          else m[8][15 - i - 1] = bit;
        }
        m[SIZE - 8][8] = 1;
      }
      function maskBit(mask, r, c) {
        switch (mask) {
          case 0:
            return (r + c) % 2 === 0;
          case 1:
            return r % 2 === 0;
          case 2:
            return c % 3 === 0;
          case 3:
            return (r + c) % 3 === 0;
          case 4:
            return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
          case 5:
            return r * c % 2 + r * c % 3 === 0;
          case 6:
            return (r * c % 2 + r * c % 3) % 2 === 0;
          case 7:
            return ((r + c) % 2 + r * c % 3) % 2 === 0;
          default:
            return false;
        }
      }
      function buildMatrix(codewords, mask) {
        const { m, fixed } = createBaseMatrix();
        drawFormat(m, 0);
        for (let i = 0; i < 15; i++) {
          if (i < 6) fixed[i][8] = 1;
          else if (i < 8) fixed[i + 1][8] = 1;
          else fixed[SIZE - 15 + i][8] = 1;
          if (i < 8) fixed[8][SIZE - i - 1] = 1;
          else if (i < 9) fixed[8][15 - i] = 1;
          else fixed[8][15 - i - 1] = 1;
        }
        fixed[SIZE - 8][8] = 1;
        const totalBits = codewords.length * 8;
        let bitIndex = 0;
        let row = SIZE - 1;
        let direction = -1;
        for (let col = SIZE - 1; col > 0; col -= 2) {
          if (col === 6) col--;
          for (; ; ) {
            for (let k = 0; k < 2; k++) {
              const c = col - k;
              if (!fixed[row][c]) {
                let bit = 0;
                if (bitIndex < totalBits) bit = codewords[bitIndex >> 3] >>> 7 - (bitIndex & 7) & 1;
                bitIndex++;
                if (maskBit(mask, row, c)) bit ^= 1;
                m[row][c] = bit;
              }
            }
            row += direction;
            if (row < 0 || row >= SIZE) {
              row -= direction;
              direction = -direction;
              break;
            }
          }
        }
        drawFormat(m, mask);
        return m;
      }
      function penalty(m) {
        let score = 0;
        for (let r = 0; r < SIZE; r++) {
          let run = 1;
          for (let c = 1; c <= SIZE; c++) {
            if (c < SIZE && m[r][c] === m[r][c - 1]) run++;
            else {
              if (run >= 5) score += 3 + (run - 5);
              run = 1;
            }
          }
        }
        for (let c = 0; c < SIZE; c++) {
          let run = 1;
          for (let r = 1; r <= SIZE; r++) {
            if (r < SIZE && m[r][c] === m[r - 1][c]) run++;
            else {
              if (run >= 5) score += 3 + (run - 5);
              run = 1;
            }
          }
        }
        for (let r = 0; r < SIZE - 1; r++) {
          for (let c = 0; c < SIZE - 1; c++) {
            const v = m[r][c];
            if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) score += 3;
          }
        }
        const P1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
        const P = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
        const checkLine = (get) => {
          for (let i = 0; i + 11 <= SIZE; i++) {
            let m1 = true;
            let m2 = true;
            for (let k = 0; k < 11; k++) {
              const v = get(i + k);
              if (v !== P1[k]) m1 = false;
              if (v !== P[k]) m2 = false;
            }
            if (m1) score += 40;
            if (m2) score += 40;
          }
        };
        for (let r = 0; r < SIZE; r++) checkLine((c) => m[r][c]);
        for (let c = 0; c < SIZE; c++) checkLine((r) => m[r][c]);
        let dark = 0;
        for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) dark += m[r][c];
        const percent = dark * 100 / (SIZE * SIZE);
        score += Math.floor(Math.abs(percent - 50) / 5) * 10;
        return score;
      }
      function matrixFor(text) {
        const bytes = Array.from(Buffer.from(String(text), "utf8"));
        const data = encodeData(bytes);
        const ec = reedSolomon(data);
        const codewords = data.concat(ec);
        let best = null;
        let bestScore = Infinity;
        for (let mask = 0; mask < 8; mask++) {
          const m = buildMatrix(codewords, mask);
          const score = penalty(m);
          if (score < bestScore) {
            bestScore = score;
            best = m;
          }
        }
        return best;
      }
      function svg(text) {
        const m = matrixFor(text);
        const quiet = 4;
        const view = SIZE + quiet * 2;
        let pathData = "";
        for (let r = 0; r < SIZE; r++) {
          for (let c = 0; c < SIZE; c++) {
            if (m[r][c]) pathData += `M${c + quiet} ${r + quiet}h1v1h-1z`;
          }
        }
        return `<svg xmlns="http://www.w.org/2000/svg" viewBox="0 0 ${view} ${view}" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="${view}" height="${view}" fill="#ffffff"/><path d="${pathData}" fill="#0b0d12"/></svg>`;
      }
      return { matrixFor, svg };
    })();
    function generateQrSvg2(text) {
      return QR.svg(text);
    }
    function getLocalIPv4s2() {
      const candidates = [];
      let interfaces = {};
      try {
        interfaces = os2.networkInterfaces();
      } catch {
        return [];
      }
      for (const [name, addresses] of Object.entries(interfaces)) {
        const lower = String(name).toLowerCase();
        for (const addr of addresses || []) {
          const family = typeof addr.family === "string" ? addr.family : addr.family === 4 ? "IPv4" : "IPv6";
          if (family !== "IPv4" || addr.internal) continue;
          if (!addr.address || addr.address.startsWith("169.254.")) continue;
          let score = 0;
          if (/wi-?fi|wlan|wireless|무선/.test(lower)) score += 50;
          else if (/ethernet|이더넷|^en|^eth/.test(lower)) score += 40;
          if (/vethernet|wsl|hyper-v|virtualbox|vbox|vmware|vmnet|docker|tailscale|zerotier|tun|tap|loopback|bluetooth|hamachi|radmin|npcap|teredo/.test(lower)) {
            score -= 100;
          }
          if (/^192\.168\./.test(addr.address)) score += 30;
          else if (/^10\./.test(addr.address)) score += 20;
          else if (/^172\.(1[6-9]|2\d|3[01])\./.test(addr.address)) score += 15;
          else score -= 10;
          candidates.push({ address: addr.address, score });
        }
      }
      candidates.sort((a, b) => b.score - a.score || a.address.localeCompare(b.address));
      const result = [];
      for (const candidate of candidates) {
        if (!result.includes(candidate.address)) result.push(candidate.address);
      }
      return result;
    }
    module2.exports = {
      DEBUG,
      envPort: envPort2,
      stamp,
      log: log2,
      vlog: vlog2,
      errorMessage: errorMessage2,
      generateQrSvg: generateQrSvg2,
      getLocalIPv4s: getLocalIPv4s2
    };
  }
});

// lib/opendeck.js
var require_opendeck = __commonJS({
  "lib/opendeck.js"(exports2, module2) {
    var { WebSocket: WebSocket2 } = require_ws();
    var { log: log2, vlog: vlog2, errorMessage: errorMessage2 } = require_platform();
    function createOpenDeckAdapter2(deps) {
      let ws = null;
      let ready = false;
      let closed = false;
      let retryTimer = null;
      const registered = /* @__PURE__ */ new Set();
      let deviceRegistered = false;
      function send(message) {
        if (!ws || ws.readyState !== WebSocket2.OPEN) return false;
        try {
          ws.send(JSON.stringify(message));
          return true;
        } catch (err) {
          log2("failed to send to OpenDeck:", errorMessage2(err));
          return false;
        }
      }
      function registrationPayload(page) {
        const target = page && page.deviceId ? page : deps.getActivePage();
        if (!target) return null;
        return {
          id: target.deviceId,
          name: `${deps.deviceName} \xB7 ${target.name}`,
          rows: target.rows,
          columns: target.columns,
          encoders: 0,
          type: 0
        };
      }
      function registerPage(page) {
        if (!page || !page.deviceId || !ready) return false;
        if (!deps.isServerOn()) return false;
        deps.prepareDevice(page);
        if (registered.has(page.deviceId)) return false;
        const payload = registrationPayload(page);
        if (!payload) return false;
        if (!send({ event: "registerDevice", payload })) return false;
        registered.add(page.deviceId);
        if (page.deviceId === deps.getActivePage()?.deviceId) deviceRegistered = true;
        vlog2(`registerDevice -> ${page.deviceId} "${page.name}" (${page.columns}x${page.rows}, ${page.rows * page.columns} keys)`);
        return true;
      }
      function registerActive() {
        if (!ready || !deps.isServerOn()) return;
        const active = deps.getActivePage();
        if (!active) return;
        const first = registerPage(active);
        for (const id of Array.from(registered)) {
          if (id !== active.deviceId) release(id);
        }
        deviceRegistered = registered.has(active.deviceId);
        if (first) {
          log2(`registerDevice -> ${active.deviceId} "${active.name}" (${active.columns}x${active.rows}, ${active.rows * active.columns} keys)`);
        }
      }
      function release(deviceId) {
        registered.delete(deviceId);
        const active = deps.getActivePage();
        if (active && deviceId === active.deviceId) deviceRegistered = false;
        if (!ready) return;
        send({ event: "deregisterDevice", payload: deviceId });
      }
      function reregisterPage(page) {
        if (!page || !page.deviceId || !ready) return;
        if (!registered.has(page.deviceId)) return;
        release(page.deviceId);
        if (registerPage(page)) {
          vlog2(`re-registerDevice -> ${page.deviceId} "${page.name}" (${page.columns}x${page.rows}, ${page.rows * page.columns} keys)`);
        }
      }
      function reregisterActive() {
        const active = deps.getActivePage();
        if (!active) return;
        reregisterPage(active);
        deviceRegistered = registered.has(active.deviceId);
        log2(`re-registerDevice -> ${active.deviceId} "${active.name}" (${active.columns}x${active.rows}, ${active.rows * active.columns} keys)`);
      }
      function unregisterAll() {
        const ids = Array.from(registered);
        registered.clear();
        deviceRegistered = false;
        if (ids.length === 0) return;
        if (ready) for (const id of ids) send({ event: "deregisterDevice", payload: id });
        log2(`deregisterDevice -> ${ids.join(", ")}`);
      }
      function unregisterPage(page) {
        if (!page || !page.deviceId) return;
        if (!registered.has(page.deviceId)) return;
        release(page.deviceId);
        vlog2(`deregisterDevice -> ${page.deviceId} "${page.name}"`);
      }
      function scheduleRetry(attempt) {
        if (closed) return;
        const MAX_ATTEMPTS = 6;
        if (attempt >= MAX_ATTEMPTS) {
          log2(`could not reach OpenDeck after ${MAX_ATTEMPTS} attempts; exiting`);
          deps.onUnreachable();
          return;
        }
        const delay = Math.min(8e3, 500 * Math.pow(2, attempt - 1));
        vlog2(`OpenDeck retry ${attempt}/${MAX_ATTEMPTS} in ${delay}ms`);
        clearTimeout(retryTimer);
        retryTimer = setTimeout(() => connect(attempt + 1), delay);
        retryTimer.unref?.();
      }
      function connect(attempt = 1) {
        if (closed) return;
        const port = deps.port();
        vlog2(`connecting to OpenDeck at ws://127.0.0.1:${port} (attempt ${attempt})`);
        let sock;
        try {
          sock = new WebSocket2(`ws://127.0.0.1:${port}`, { perMessageDeflate: false });
        } catch (err) {
          log2("failed to create OpenDeck socket:", errorMessage2(err));
          scheduleRetry(attempt);
          return;
        }
        ws = sock;
        let opened = false;
        sock.on("open", () => {
          if (ws !== sock) return;
          opened = true;
          sock.send(JSON.stringify({ event: deps.registerEvent(), uuid: deps.pluginUUID() }));
          ready = true;
          log2(`registered with OpenDeck (plugin=${deps.pluginUUID()})`);
          registerActive();
        });
        sock.on("message", (data, isBinary) => {
          if (isBinary) return;
          let event;
          try {
            event = JSON.parse(data.toString("utf8"));
          } catch {
            return;
          }
          if (event && typeof event === "object") deps.onEvent(event);
        });
        sock.on("error", (err) => {
          if (ws === sock) vlog2("OpenDeck socket error:", errorMessage2(err));
        });
        sock.on("close", () => {
          if (ws === sock) {
            ws = null;
            ready = false;
            deviceRegistered = false;
            registered.clear();
          }
          if (closed) return;
          if (!opened) {
            scheduleRetry(attempt);
            return;
          }
          log2("OpenDeck connection closed; shutting down");
          deps.onClosed();
        });
      }
      function close() {
        closed = true;
        clearTimeout(retryTimer);
        retryTimer = null;
        const sock = ws;
        ws = null;
        ready = false;
        if (!sock) return;
        try {
          sock.close(1e3, "plugin-shutdown");
        } catch {
        }
      }
      return {
        send,
        connect,
        registerPage,
        registerActive,
        release,
        reregisterPage,
        reregisterActive,
        unregisterAll,
        unregisterPage,
        close,
        isReady: () => ready,
        isRegistered: (deviceId) => registered.has(deviceId),
        isDeviceRegistered: () => deviceRegistered,
        setDeviceRegistered: (value) => {
          deviceRegistered = !!value;
        },
        registeredCount: () => registered.size
      };
    }
    module2.exports = { createOpenDeckAdapter: createOpenDeckAdapter2 };
  }
});

// lib/phone.js
var require_phone = __commonJS({
  "lib/phone.js"(exports2, module2) {
    var http2 = require("http");
    var fs2 = require("fs");
    var path2 = require("path");
    var zlib = require("zlib");
    var crypto = require("crypto");
    var { WebSocketServer } = require_ws();
    var WEB_MANIFEST = {
      name: "Bitgaram WebDeck",
      short_name: "WebDeck",
      description: "OpenDeck virtual stream deck",
      start_url: "/",
      scope: "/",
      display: "standalone",
      orientation: "any",
      background_color: "#07080b",
      theme_color: "#07080b",
      icons: [
        { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
        { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
        { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }
      ]
    };
    var WEB_SERVICE_WORKER = `'use strict';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (event) { event.waitUntil(self.clients.claim()); });
// No fetch handler: every request goes to the network exactly as before.
`;
    function createPhoneTransport2(deps) {
      const { clients, config } = deps;
      let server = null;
      let wss = null;
      let on = false;
      let starting = false;
      let heartbeatTimer = null;
      let lastError = null;
      let port = config.webPort;
      let counter = 0;
      let opChain = Promise.resolve();
      function queueOp(fn) {
        const run = opChain.then(fn, fn);
        opChain = run.then(
          () => void 0,
          () => void 0
        );
        return run;
      }
      function start(reason = "api") {
        return queueOp(() => doStart(reason));
      }
      function stop(reason = "api") {
        return queueOp(() => doStop(reason));
      }
      function toggle() {
        return queueOp(() => {
          if (on) return doStop("toggle");
          return doStart("toggle");
        });
      }
      async function doStart(reason) {
        if (on || deps.isShuttingDown()) return deps.getStatus();
        starting = true;
        lastError = null;
        deps.vlog(`starting phone web server (${reason})`);
        try {
          const bound = await bindServer();
          if (deps.isShuttingDown()) {
            try {
              bound.wss.close();
            } catch {
            }
            try {
              bound.server.closeAllConnections?.();
              bound.server.close();
            } catch {
            }
            starting = false;
            return deps.getStatus();
          }
          server = bound.server;
          wss = bound.wss;
          port = bound.port;
          on = true;
          starting = false;
          startHeartbeat();
          deps.registerActive();
          const urls = deps.getLocalIPv4s().map((ip) => `http://${ip}:${port}`);
          deps.log(`phone web server ON (${reason}) -> ${urls.length ? urls.join(", ") : `port ${port} (no LAN IPv4 found)`}`);
        } catch (err) {
          starting = false;
          on = false;
          server = null;
          wss = null;
          port = config.webPort;
          if (err && err.code === "EADDRINUSE") {
            lastError = `\uD3EC\uD2B8 ${config.webPort}\uBD80\uD130 \uB300\uCCB4 \uD3EC\uD2B8\uAE4C\uC9C0 \uBAA8\uB450 \uB2E4\uB978 \uD504\uB85C\uADF8\uB7A8\uC5D0\uC11C \uC0AC\uC6A9 \uC911\uC785\uB2C8\uB2E4.`;
          } else {
            lastError = `\uC6F9 \uC11C\uBC84\uB97C \uC2DC\uC791\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4: ${deps.errorMessage(err)}`;
          }
          deps.log("failed to start phone web server:", lastError);
        }
        return deps.getStatus();
      }
      async function doStop(reason) {
        lastError = null;
        const srv = server;
        const wsServer = wss;
        server = null;
        wss = null;
        on = false;
        starting = false;
        stopHeartbeat();
        if (!srv) return deps.getStatus();
        const list = Array.from(clients.keys());
        for (const ws of list) {
          try {
            ws.send(JSON.stringify({ type: "server-off" }));
          } catch {
          }
        }
        for (const ws of list) {
          try {
            ws.close(1001, "server-off");
          } catch {
            try {
              ws.terminate();
            } catch {
            }
          }
        }
        if (list.length > 0) {
          await new Promise((resolve) => {
            let pending = list.length;
            let finished = false;
            let timer = null;
            const finish = () => {
              if (finished) return;
              finished = true;
              if (timer) clearTimeout(timer);
              resolve();
            };
            const done = () => {
              pending -= 1;
              if (pending <= 0) finish();
            };
            list.forEach((ws) => {
              if (ws.readyState === 3) done();
              else ws.once("close", done);
            });
            if (!finished) {
              timer = setTimeout(() => {
                for (const ws of list) {
                  try {
                    ws.terminate();
                  } catch {
                  }
                }
                finish();
              }, 250);
            }
          });
        }
        deps.unregisterAll();
        for (const ws of Array.from(clients.keys())) clients.delete(ws);
        deps.resetSlots(false);
        try {
          wsServer?.close();
        } catch {
        }
        try {
          srv.closeAllConnections?.();
        } catch {
        }
        await new Promise((resolve) => {
          let done = false;
          const finish = () => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            resolve();
          };
          const timer = setTimeout(finish, 2e3);
          timer.unref?.();
          try {
            srv.close(finish);
          } catch {
            finish();
          }
        });
        deps.log(`phone web server OFF (${reason}); port ${port} closed`);
        return deps.getStatus();
      }
      async function bindServer() {
        let lastErr = null;
        for (let i = 0; i < 10; i++) {
          if (deps.isShuttingDown()) break;
          const candidate = config.webPort + i;
          if (candidate === config.controlPort()) continue;
          try {
            return await bindServerOnPort(candidate);
          } catch (err) {
            lastErr = err;
            if (!err || err.code !== "EADDRINUSE") break;
            deps.log(`phone web server port ${candidate} is in use; trying ${candidate + 1}`);
          }
        }
        throw lastErr || new Error("phone web server unavailable");
      }
      function bindServerOnPort(bindPort) {
        return new Promise((resolve, reject) => {
          let settled = false;
          const srv = http2.createServer(handleHttp);
          const wsServer = new WebSocketServer({ noServer: true, perMessageDeflate: false, maxPayload: 64 * 1024 });
          srv.headersTimeout = config.httpHeadersTimeoutMs;
          srv.requestTimeout = config.httpRequestTimeoutMs;
          srv.keepAliveTimeout = config.httpKeepAliveTimeoutMs;
          srv.maxConnections = 64;
          const listenTimer = setTimeout(() => {
            onError(Object.assign(new Error(`listen timeout on port ${bindPort}`), { code: "ETIMEDOUT" }));
          }, config.listenTimeoutMs);
          listenTimer.unref?.();
          srv.on("upgrade", (req, socket, head) => {
            let pathname = "";
            try {
              pathname = new URL(req.url, "http://localhost").pathname;
            } catch {
              pathname = "";
            }
            if (pathname !== "/ws") {
              try {
                socket.write("HTTP/1.1 404 Not Found\r\nConnection: close\r\nContent-Length: 0\r\n\r\n");
              } catch {
              }
              socket.destroy();
              return;
            }
            wsServer.handleUpgrade(req, socket, head, (ws) => wsServer.emit("connection", ws, req));
          });
          srv.on("clientError", (err, socket) => {
            try {
              socket.destroy();
            } catch {
            }
          });
          wsServer.on("connection", handleConnection);
          wsServer.on("error", (err) => deps.vlog("phone wss error:", deps.errorMessage(err)));
          const onError = (err) => {
            if (settled) return;
            settled = true;
            clearTimeout(listenTimer);
            try {
              wsServer.close();
            } catch {
            }
            try {
              srv.close();
            } catch {
            }
            reject(err);
          };
          srv.once("error", onError);
          srv.listen({ port: bindPort, host: "0.0.0.0", exclusive: true }, () => {
            if (settled) return;
            settled = true;
            clearTimeout(listenTimer);
            srv.removeListener("error", onError);
            srv.on("error", (err) => deps.log("phone web server error:", deps.errorMessage(err)));
            resolve({ server: srv, wss: wsServer, port: bindPort });
          });
        });
      }
      function startHeartbeat() {
        stopHeartbeat();
        heartbeatTimer = setInterval(() => {
          for (const ws of Array.from(clients.keys())) {
            if (ws.bufferedAmount > config.clientMaxBufferedBytes) {
              deps.log(`phone client #${ws.client ? ws.client.id : "?"} fell behind (${ws.bufferedAmount} bytes); dropping`);
              try {
                ws.terminate();
              } catch {
              }
              continue;
            }
            if (ws.isAlive === false) {
              ws.missedPings = (ws.missedPings || 0) + 1;
              if (ws.missedPings >= config.heartbeatMissLimit) {
                deps.log("phone client stopped responding; dropping connection");
                try {
                  ws.terminate();
                } catch {
                }
                continue;
              }
            } else {
              ws.missedPings = 0;
            }
            ws.isAlive = false;
            try {
              ws.ping();
            } catch {
            }
          }
        }, config.heartbeatMs);
        heartbeatTimer.unref?.();
      }
      function stopHeartbeat() {
        if (heartbeatTimer) {
          clearInterval(heartbeatTimer);
          heartbeatTimer = null;
        }
      }
      function baseHeaders2(extra) {
        return {
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
          "Referrer-Policy": "no-referrer",
          ...extra
        };
      }
      function sendText(res, status, text, extra) {
        if (res.headersSent || res.writableEnded) return;
        const body = Buffer.from(text, "utf8");
        res.writeHead(status, baseHeaders2({ "Content-Type": "text/plain; charset=utf-8", "Content-Length": body.length, ...extra }));
        res.end(body);
      }
      const assetCache = /* @__PURE__ */ new Map();
      const BROTLI_QUALITY = 9;
      const GZIP_LEVEL = 9;
      const COMPRESS_MIN_BYTES = 1024;
      function encodeAsset(filePath, stats) {
        const raw = fs2.readFileSync(filePath);
        const cached = { mtimeMs: stats.mtimeMs, size: stats.size, raw, gzip: null, br: null, etag: null };
        cached.etag = '"' + crypto.createHash("sha1").update(raw).digest("base64url").slice(0, 20) + '"';
        if (raw.length >= COMPRESS_MIN_BYTES) {
          try {
            cached.gzip = zlib.gzipSync(raw, { level: GZIP_LEVEL });
          } catch {
            cached.gzip = null;
          }
          try {
            cached.br = zlib.brotliCompressSync(raw, {
              params: { [zlib.constants.BROTLI_PARAM_QUALITY]: BROTLI_QUALITY }
            });
          } catch {
            cached.br = null;
          }
        }
        return cached;
      }
      function loadAsset(filePath) {
        let stats;
        try {
          stats = fs2.statSync(filePath);
        } catch {
          assetCache.delete(filePath);
          return null;
        }
        const cached = assetCache.get(filePath);
        if (cached && cached.mtimeMs === stats.mtimeMs && cached.size === stats.size) return cached;
        try {
          const fresh = encodeAsset(filePath, stats);
          assetCache.set(filePath, fresh);
          return fresh;
        } catch {
          assetCache.delete(filePath);
          return null;
        }
      }
      function acceptedQuality(accept, coding) {
        const named = new RegExp(`(?:^|,)\\s*${coding}\\s*(?:;\\s*q=([0-9.]+))?\\s*(?:,|$)`);
        const explicit = named.exec(accept);
        if (explicit) return explicit[1] === void 0 ? 1 : Number(explicit[1]) || 0;
        const wildcard = /(?:^|,)\s*\*\s*(?:;\s*q=([0-9.]+))?\s*(?:,|$)/.exec(accept);
        if (wildcard) return wildcard[1] === void 0 ? 1 : Number(wildcard[1]) || 0;
        return 0;
      }
      function pickEncoding(req, asset) {
        if (!asset.gzip && !asset.br) return null;
        const accept = String(req.headers["accept-encoding"] || "").toLowerCase();
        const acceptsBr = asset.br && acceptedQuality(accept, "br") > 0;
        const acceptsGzip = asset.gzip && acceptedQuality(accept, "gzip") > 0;
        if (!acceptsBr && !acceptsGzip) return null;
        if (acceptsGzip && (!acceptsBr || asset.gzip.length <= asset.br.length)) {
          return { body: asset.gzip, encoding: "gzip" };
        }
        return { body: asset.br, encoding: "br" };
      }
      function sendAsset(req, res, filePath, contentType, headOnly, extra) {
        if (res.headersSent || res.writableEnded) return;
        const asset = loadAsset(filePath);
        if (!asset) {
          sendText(res, 404, "Not found", extra);
          return;
        }
        const headers = { "Content-Type": contentType, ETag: asset.etag, Vary: "Accept-Encoding" };
        const ifNoneMatch = req.headers["if-none-match"];
        if (ifNoneMatch) {
          const candidates = ifNoneMatch.split(",").map((s) => s.trim());
          if (candidates.includes(asset.etag) || candidates.includes("*")) {
            res.writeHead(304, baseHeaders2(headers));
            res.end();
            return;
          }
        }
        const picked = pickEncoding(req, asset);
        const body = picked ? picked.body : asset.raw;
        if (picked) headers["Content-Encoding"] = picked.encoding;
        headers["Content-Length"] = body.length;
        res.writeHead(200, baseHeaders2({ ...headers, ...extra }));
        res.end(headOnly ? void 0 : body);
      }
      function normalizeDeckCode(raw) {
        if (typeof raw !== "string") return "";
        let text = raw;
        try {
          text = decodeURIComponent(text);
        } catch {
        }
        return text.replace(/[\s-]+/g, "").toLowerCase();
      }
      function escapeHtml(value) {
        return String(value).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
      }
      function renderEntryPage(error) {
        const errorBlock = error ? `<div class="err" id="err" role="alert">${escapeHtml(error)}</div>` : '<div class="err" id="err" role="alert" hidden></div>';
        return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="dark light">
<title>WebDeck</title>
<style>
  :root { color-scheme: dark light; }
  html, body { margin: 0; min-height: 100%; }
  body {
display: grid; place-items: center; padding: 24px; box-sizing: border-box;
background: #0b0d12; color: #e9edf5;
font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans KR", sans-serif;
  }
  @media (prefers-color-scheme: light) {
body { background: #eef1f6; color: #16202e; }
.card { background: #fff; border-color: rgba(15,23,42,.12); box-shadow: 0 18px 44px rgba(15,23,42,.12); }
.sub, .hint { color: #5d6b80; }
.code { background: #f4f6fa; border-color: rgba(15,23,42,.18); color: #16202e; }
.code::placeholder { color: #7a8698; }
  }
  .card {
width: 100%; max-width: 24rem; padding: 24px; border-radius: 18px; box-sizing: border-box; text-align: center;
border: 1px solid rgba(255,255,255,.1); background: #11141c;
box-shadow: 0 18px 50px rgba(0,0,0,.5);
  }
  .title { font-size: 17px; font-weight: 700; }
  .sub { margin-top: 8px; font-size: 13px; line-height: 1.55; color: #8b93a7; word-break: keep-all; }
  form { margin-top: 18px; display: grid; gap: 10px; }
  .code {
width: 100%; box-sizing: border-box; padding: 13px 14px; border-radius: 12px;
border: 1px solid rgba(255,255,255,.18); background: #0b0e15; color: #e9edf5;
font: 600 18px/1.2 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
letter-spacing: .12em; text-align: center; text-transform: lowercase;
  }
  .code::placeholder { color: #6b7488; letter-spacing: 0; font-weight: 500; font-size: 14px; text-transform: none; }
  .code:focus { outline: 2px solid #4f8bff; outline-offset: 2px; }
  .go {
border: 0; border-radius: 12px; padding: 13px 16px; cursor: pointer;
background: #2f6bff; color: #fff; font-family: inherit; font-size: 15px; font-weight: 700; line-height: 1.1;
  }
  .go:active { transform: translateY(1px); }
  .go:focus-visible { outline: 2px solid #9dbcff; outline-offset: 2px; }
  .err { margin-top: 12px; font-size: 13px; line-height: 1.45; color: #ff8a8a; }
  .err[hidden] { display: none; }
  .hint { margin-top: 12px; font-size: 12px; line-height: 1.5; color: #8b93a7; }
</style></head>
<body><div class="card">
  <div class="title">WebDeck \uC811\uC18D \uCF54\uB4DC</div>
  <div class="sub">PC\uC758 WebDeck \uC81C\uC5B4 \uD654\uBA74\uC5D0 \uD45C\uC2DC\uB41C <b>\uB371 \uC8FC\uC18C \uCF54\uB4DC</b> 8\uC790\uB9AC\uB97C \uC785\uB825\uD558\uC138\uC694.<br>QR\uC744 \uCC0D\uC5B4 \uB4E4\uC5B4\uAC00\uB3C4 \uB429\uB2C8\uB2E4.</div>
  <form method="post" action="/unlock" id="form" novalidate>
<input class="code" id="code" name="code" type="text" inputmode="text" autocomplete="off"
  autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="24"
  placeholder="\uB371 \uC8FC\uC18C \uCF54\uB4DC 8\uC790\uB9AC" aria-label="\uB371 \uC8FC\uC18C \uCF54\uB4DC" autofocus>
<button class="go" type="submit">\uC811\uC18D</button>
  </form>
  ${errorBlock}
  <div class="hint">\uCF54\uB4DC\uB294 \uC81C\uC5B4 \uD654\uBA74\uC5D0\uC11C \uD655\uC778\uD558\uAC70\uB098 \uBCF5\uC0AC\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.</div>
</div>
<script>
(function () {
  var form = document.getElementById('form');
  var input = document.getElementById('code');
  var err = document.getElementById('err');
  function norm(v) { return String(v || '').replace(/[\\s-]+/g, '').toLowerCase(); }
  form.addEventListener('submit', function (ev) {
var code = norm(input.value);
input.value = code;
if (!/^[a-z0-9]{8}$/.test(code)) {
  ev.preventDefault();
  err.textContent = code ? '\uB371 \uC8FC\uC18C \uCF54\uB4DC 8\uC790\uB9AC\uB97C \uC815\uD655\uD788 \uC785\uB825\uD574 \uC8FC\uC138\uC694.' : '\uB371 \uC8FC\uC18C \uCF54\uB4DC\uB97C \uC785\uB825\uD574 \uC8FC\uC138\uC694.';
  err.hidden = false;
  input.focus();
}
  });
  try { input.focus(); } catch (e) {}
})();
</script>
</body></html>`;
      }
      function sendEntryPage(res, options = {}) {
        if (res.headersSent || res.writableEnded) return;
        const body = Buffer.from(renderEntryPage(options.error || ""), "utf8");
        res.writeHead(options.status || 200, baseHeaders2({ "Content-Type": "text/html; charset=utf-8", "Content-Length": body.length }));
        res.end(options.headOnly ? void 0 : body);
      }
      function readRequestBody(req, limit) {
        return new Promise((resolve, reject) => {
          const chunks = [];
          let size = 0;
          let tooLarge = false;
          req.on("data", (chunk) => {
            if (tooLarge) return;
            size += chunk.length;
            if (size > limit) {
              tooLarge = true;
              chunks.length = 0;
              return;
            }
            chunks.push(chunk);
          });
          req.on("end", () => {
            if (tooLarge) reject(new Error("body too large"));
            else resolve(Buffer.concat(chunks).toString("utf8"));
          });
          req.on("error", reject);
          req.on("aborted", () => reject(new Error("request aborted")));
        });
      }
      function signIn(req, res) {
        if (deps.hasSession(req)) {
          res.writeHead(303, baseHeaders2({ Location: "/" }));
          res.end();
          return;
        }
        const issued = deps.issueSession(req);
        res.writeHead(303, baseHeaders2({ Location: "/", "Set-Cookie": issued.cookie }));
        res.end();
      }
      function handleUnlockPost(req, res, pathname) {
        if (pathname !== "/unlock") {
          req.resume();
          sendText(res, 405, "Method not allowed", { Allow: "GET, HEAD" });
          return;
        }
        readRequestBody(req, 2048).then((raw) => {
          let candidate = "";
          try {
            candidate = new URLSearchParams(raw).get("code") || "";
          } catch {
            candidate = "";
          }
          const code = normalizeDeckCode(candidate);
          if (!deps.checkDeckCode(code)) {
            sendEntryPage(res, {
              error: code ? "\uCF54\uB4DC\uAC00 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uD655\uC778\uD574 \uC8FC\uC138\uC694." : "\uB371 \uC8FC\uC18C \uCF54\uB4DC\uB97C \uC785\uB825\uD574 \uC8FC\uC138\uC694."
            });
            return;
          }
          signIn(req, res);
        }).catch(() => {
          if (!res.headersSent && !res.writableEnded) sendText(res, 400, "Bad request");
        });
      }
      function handleHttp(req, res) {
        let pathname = "/";
        try {
          pathname = new URL(req.url, "http://localhost").pathname;
        } catch {
          sendText(res, 400, "Bad request");
          return;
        }
        const method = req.method || "GET";
        if (method === "POST") {
          handleUnlockPost(req, res, pathname);
          return;
        }
        if (method !== "GET" && method !== "HEAD") {
          sendText(res, 405, "Method not allowed", { Allow: "GET, HEAD, POST" });
          return;
        }
        const headOnly = method === "HEAD";
        if (pathname === "/d" || pathname.startsWith("/d/")) {
          const raw = pathname.length > 3 ? pathname.slice(3).replace(/\/+$/, "") : "";
          if (!deps.checkDeckCode(normalizeDeckCode(raw))) {
            sendText(res, 404, "Not found");
            return;
          }
          signIn(req, res);
          return;
        }
        if (pathname.length > 1 && pathname.indexOf("/", 1) < 0) {
          const code = normalizeDeckCode(pathname.slice(1));
          if (deps.checkDeckCode(code)) {
            signIn(req, res);
            return;
          }
        }
        const authed = deps.hasSession(req);
        if (pathname === "/" || pathname === "/index.html") {
          if (!authed) {
            sendEntryPage(res, { headOnly });
            return;
          }
          sendAsset(req, res, config.webIndex, "text/html; charset=utf-8", headOnly);
          return;
        }
        if (!authed) {
          sendText(res, 404, "Not found");
          return;
        }
        if (pathname === "/manifest.webmanifest") {
          const body = Buffer.from(JSON.stringify(WEB_MANIFEST));
          res.writeHead(200, baseHeaders2({ "Content-Type": "application/manifest+json; charset=utf-8", "Content-Length": body.length }));
          res.end(headOnly ? void 0 : body);
          return;
        }
        if (pathname === "/icon.svg") {
          sendAsset(req, res, config.appIcon, "image/svg+xml", headOnly);
          return;
        }
        if (pathname === "/icon-192.png" || pathname === "/icon-512.png" || pathname === "/apple-touch-icon.png") {
          sendAsset(req, res, path2.join(config.webDir, pathname.slice(1)), "image/png", headOnly);
          return;
        }
        if (pathname === "/sw.js") {
          if (headOnly) {
            res.writeHead(200, baseHeaders2({ "Content-Type": "text/javascript; charset=utf-8" }));
            res.end();
            return;
          }
          const body = Buffer.from(WEB_SERVICE_WORKER, "utf8");
          res.writeHead(200, baseHeaders2({
            "Content-Type": "text/javascript; charset=utf-8",
            "Content-Length": body.length,
            "Service-Worker-Allowed": "/"
          }));
          res.end(body);
          return;
        }
        if (pathname === "/favicon.ico") {
          res.writeHead(204, baseHeaders2());
          res.end();
          return;
        }
        sendText(res, 404, "Not found");
      }
      function handleConnection(ws, req) {
        if (!on || deps.isShuttingDown()) {
          try {
            ws.close(1001, "server-off");
          } catch {
          }
          return;
        }
        if (!deps.hasSession(req)) {
          try {
            ws.close(4401, "unauthorized");
          } catch {
          }
          return;
        }
        const client = {
          id: ++counter,
          ip: deps.normalizeIp(req.socket.remoteAddress),
          since: Date.now(),
          // Ties the socket to the cookie session so "disconnect this device" can
          // close exactly that phone's socket instead of every phone.
          sessionId: typeof deps.getSessionId === "function" ? deps.getSessionId(req) : null
        };
        ws.isAlive = true;
        ws.missedPings = 0;
        ws.client = client;
        ws.pressedKeys = /* @__PURE__ */ new Map();
        ws.rateWindowStart = Date.now();
        ws.rateCount = 0;
        clients.set(ws, client);
        deps.log(`phone connected (#${client.id}, ${client.ip}); clients=${clients.size}`);
        ws.on("pong", () => {
          ws.isAlive = true;
        });
        ws.on("message", (data, isBinary) => {
          ws.isAlive = true;
          if (isBinary) return;
          const now = Date.now();
          if (now - ws.rateWindowStart >= config.clientRateWindowMs) {
            ws.rateWindowStart = now;
            ws.rateCount = 0;
          }
          ws.rateCount += 1;
          if (ws.rateCount > config.clientRateLimit) {
            if (ws.rateCount === config.clientRateLimit + 1) {
              deps.log(`phone #${client.id} is sending too many messages; throttling`);
            }
            return;
          }
          let msg;
          try {
            msg = JSON.parse(data.toString("utf8"));
          } catch {
            return;
          }
          if (!msg || typeof msg !== "object") return;
          switch (msg.type) {
            case "keyDown":
            case "keyUp": {
              const position = deps.toPosition(msg.position);
              if (position === null) return;
              if (msg.type === "keyDown") {
                const device2 = deps.getActiveDeviceId();
                deps.sendToOpenDeck({ event: "keyDown", payload: { device: device2, position } });
                ws.pressedKeys.set(position, device2);
                break;
              }
              const pressedDevice = ws.pressedKeys.get(position);
              const device = pressedDevice || deps.getActiveDeviceId();
              deps.sendToOpenDeck({ event: "keyUp", payload: { device, position } });
              ws.pressedKeys.delete(position);
              break;
            }
            case "resize":
            case "keyScale":
            case "swapKeys":
            case "setLabel":
            case "switchPage":
            case "createPage":
            case "renamePage":
            case "movePage":
            case "duplicatePage":
            case "deletePage":
            case "resetAll": {
              deps.handleLayoutMessage(msg, client);
              break;
            }
            case "disconnect": {
              deps.log(`phone #${client.id} requested disconnect`);
              releasePressedKeys(ws);
              clients.delete(ws);
              try {
                ws.close(1e3, "client-disconnect");
              } catch {
                try {
                  ws.terminate();
                } catch {
                }
              }
              break;
            }
            case "shutdownServer": {
              deps.log(`phone #${client.id} requested server shutdown`);
              try {
                deps.sendToClient(ws, { type: "shutting-down", scope: "server" });
              } catch {
              }
              releasePressedKeys(ws);
              setTimeout(() => {
                stop("phone-request").catch((err) => deps.log("server shutdown failed:", deps.errorMessage(err))).finally(() => {
                  if (typeof deps.shutdownPlugin === "function") {
                    deps.shutdownPlugin("phone-request").catch?.((err) => {
                      deps.log("plugin shutdown failed:", deps.errorMessage(err));
                    });
                  }
                });
              }, 60);
              break;
            }
            case "hello": {
              deps.sendToClient(ws, deps.buildStateMessage());
              break;
            }
            case "ping": {
              deps.sendToClient(ws, { type: "pong", t: Date.now() });
              break;
            }
            default:
              break;
          }
        });
        ws.on("close", () => handleDisconnect(ws));
        ws.on("error", (err) => deps.vlog(`phone socket error (#${client.id}):`, deps.errorMessage(err)));
        deps.registerActive();
        deps.sendToClient(ws, deps.buildStateMessage());
      }
      function releasePressedKeys(ws) {
        if (!ws || !ws.pressedKeys || ws.pressedKeys.size === 0) return;
        for (const [position, device] of ws.pressedKeys) {
          if (!device || !Number.isInteger(position)) continue;
          deps.sendToOpenDeck({ event: "keyUp", payload: { device, position } });
        }
        ws.pressedKeys.clear();
      }
      function handleDisconnect(ws) {
        const removed = clients.delete(ws);
        if (!removed) return;
        const id = ws.client ? ws.client.id : "?";
        releasePressedKeys(ws);
        deps.log(`phone disconnected (#${id}); clients=${clients.size}`);
      }
      return {
        start,
        stop,
        toggle,
        isServerOn: () => on,
        isStarting: () => starting,
        getPort: () => port,
        getLastError: () => lastError,
        stopHeartbeat,
        clientCount: () => clients.size
      };
    }
    module2.exports = { createPhoneTransport: createPhoneTransport2 };
  }
});

// lib/usb.js
var require_usb = __commonJS({
  "lib/usb.js"(exports2, module2) {
    var { execFile } = require("child_process");
    var fs2 = require("fs");
    var os2 = require("os");
    var path2 = require("path");
    var ADB_TIMEOUT_MS = 3500;
    var USB_IFACE_RE = /usb|rndis|rmnet|ncm|ecm|android|tether|\uD14C\uB354\uB9C1|\uC720\uC120/i;
    var NON_PHONE_RE = /vethernet|wsl|hyper-v|virtualbox|vbox|vmware|vmnet|docker|tailscale|zerotier|tun|tap|loopback|hamachi|radmin|npcap|teredo|bluetooth/i;
    function adbBinaryName() {
      return process.platform === "win32" ? "adb.exe" : "adb";
    }
    function bundledAdbPath(rootDir) {
      if (!rootDir) return null;
      const osKey = process.platform === "win32" ? "win" : process.platform === "darwin" ? "darwin" : "linux";
      const p = path2.join(rootDir, `${osKey}-${process.arch}`, "platform-tools", adbBinaryName());
      return fs2.existsSync(p) ? p : null;
    }
    function systemAdbCandidates() {
      const out = [];
      const home = os2.homedir();
      out.push("adb");
      if (process.platform === "win32") {
        if (process.env.ANDROID_HOME) out.push(`${process.env.ANDROID_HOME}\\platform-tools\\adb.exe`);
        if (process.env.ANDROID_SDK_ROOT) out.push(`${process.env.ANDROID_SDK_ROOT}\\platform-tools\\adb.exe`);
        if (process.env.LOCALAPPDATA) out.push(`${process.env.LOCALAPPDATA}\\Android\\Sdk\\platform-tools\\adb.exe`);
        out.push("C:\\adb\\adb.exe");
        out.push(`${home}\\AppData\\Local\\Android\\Sdk\\platform-tools\\adb.exe`);
      } else if (process.platform === "darwin") {
        out.push("/opt/homebrew/bin/adb");
        out.push("/usr/local/bin/adb");
        out.push(`${home}/Library/Android/sdk/platform-tools/adb`);
      } else {
        out.push("/usr/bin/adb");
        out.push("/usr/local/bin/adb");
        out.push(`${home}/Android/Sdk/platform-tools/adb`);
      }
      return out;
    }
    function run(file, args) {
      return new Promise((resolve) => {
        let settled = false;
        const done = (result) => {
          if (settled) return;
          settled = true;
          resolve(result);
        };
        try {
          execFile(file, args, { timeout: ADB_TIMEOUT_MS, windowsHide: true, maxBuffer: 64 * 1024 }, (err, stdout, stderr) => {
            done({
              ok: !err,
              out: String(stdout || ""),
              err: err ? String(stderr || err.message || "") : String(stderr || "")
            });
          });
        } catch (err) {
          done({ ok: false, out: "", err: String(err && err.message ? err.message : err) });
        }
      });
    }
    function createUsbBridge2(deps) {
      const log2 = deps.log;
      let adbPath = null;
      let adbSource = null;
      let adbProbed = false;
      let busy = false;
      const opened = /* @__PURE__ */ new Set();
      const stayApplied = /* @__PURE__ */ new Set();
      const state = {
        adbAvailable: false,
        adbSource: null,
        devices: [],
        // serials currently reverse-mapped
        unauthorized: 0,
        // phones waiting at the "Allow USB debugging?" dialog
        reversePort: null,
        // port that adb reverse is forwarding, if any
        reverseError: null,
        stayOn: false,
        tetherIps: [],
        // addresses of USB-tether adapters on this machine
        checkedAt: 0
      };
      function usbInterfaceIps() {
        const ips = [];
        let ifaces;
        try {
          ifaces = deps.getIfaces();
        } catch {
          return ips;
        }
        for (const [name, addrs] of Object.entries(ifaces || {})) {
          const lower = String(name).toLowerCase();
          if (NON_PHONE_RE.test(lower)) continue;
          if (!USB_IFACE_RE.test(lower) && !USB_IFACE_RE.test(String(name))) continue;
          for (const addr of addrs || []) {
            const family = typeof addr.family === "string" ? addr.family : addr.family === 4 ? "IPv4" : "IPv6";
            if (family !== "IPv4" || addr.internal) continue;
            if (!addr.address || addr.address.startsWith("169.254.")) continue;
            if (!ips.includes(addr.address)) ips.push(addr.address);
          }
        }
        return ips;
      }
      async function resolveAdb() {
        if (adbProbed) return adbPath;
        adbProbed = true;
        const bundled = bundledAdbPath(deps.adbDir);
        if (bundled) {
          const res = await run(bundled, ["version"]);
          if (res.ok) {
            adbPath = bundled;
            adbSource = "bundled";
            return adbPath;
          }
          log2("usb: bundled adb did not start; falling back to a system install");
        }
        for (const candidate of systemAdbCandidates()) {
          const res = await run(candidate, ["version"]);
          if (res.ok) {
            adbPath = candidate;
            adbSource = "system";
            return adbPath;
          }
        }
        return adbPath;
      }
      async function deviceList() {
        if (!adbPath) return { authorized: [], unauthorized: [] };
        const res = await run(adbPath, ["devices"]);
        if (!res.ok) return { authorized: [], unauthorized: [] };
        const authorized = [];
        const unauthorized = [];
        for (const line of res.out.split(/\r?\n/).slice(1)) {
          const trimmed = line.trim();
          if (!trimmed || /^List of devices/i.test(trimmed)) continue;
          const parts = trimmed.split(/\s+/);
          const serial = parts[0];
          const status = parts[1];
          if (!serial) continue;
          if (status === "device") authorized.push(serial);
          else if (status === "unauthorized") unauthorized.push(serial);
        }
        return { authorized, unauthorized };
      }
      async function applyReverse(port, serials) {
        if (serials.length === 0) {
          state.devices = [];
          state.reversePort = null;
          state.reverseError = "USB \uC5F0\uACB0\uB41C Android \uAE30\uAE30\uB97C \uCC3E\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4.";
          return;
        }
        let okCount = 0;
        let lastErr = null;
        for (const serial of serials) {
          const res = await run(adbPath, ["-s", serial, "reverse", `tcp:${port}`, `tcp:${port}`]);
          if (res.ok) okCount++;
          else lastErr = res.err || "adb reverse failed";
        }
        state.devices = okCount > 0 ? serials : [];
        state.reversePort = okCount > 0 ? port : null;
        state.reverseError = okCount > 0 ? null : lastErr;
        if (okCount > 0) log2(`usb: adb reverse tcp:${port} -> ${okCount}/${serials.length} device(s)`);
      }
      async function openOnPhone(serial, url) {
        if (!adbPath || !url) return false;
        try {
          await run(adbPath, ["-s", serial, "shell", "input", "keyevent", "KEYCODE_WAKEUP"]);
          const res = await run(adbPath, ["-s", serial, "shell", "am", "start", "-a", "android.intent.action.VIEW", "-d", url]);
          if (!res.ok) {
            log2("usb: could not open the deck on the phone:", res.err);
            return false;
          }
          log2(`usb: deck opened on ${serial}`);
          return true;
        } catch (err) {
          log2("usb: open failed:", err && err.message ? err.message : String(err));
          return false;
        }
      }
      async function applyStayOn(serial, on) {
        if (!adbPath) return false;
        const res = await run(adbPath, ["-s", serial, "shell", "svc", "power", "stayon", on ? "usb" : "false"]);
        return res.ok;
      }
      async function refresh(force) {
        if (busy) return getState();
        busy = true;
        try {
          if (!adbProbed || force && !adbPath) {
            adbProbed = false;
            await resolveAdb();
          }
          state.adbAvailable = !!adbPath;
          state.adbSource = adbSource;
          state.tetherIps = usbInterfaceIps();
          const port = deps.getPort();
          if (adbPath && port) {
            const list = await deviceList();
            state.unauthorized = list.unauthorized.length;
            const portChanged = state.reversePort !== null && state.reversePort !== port;
            if (portChanged) opened.clear();
            const changed = list.authorized.join(",") !== state.devices.join(",") || state.reversePort !== port;
            if (changed || force) await applyReverse(port, list.authorized);
            const openUrl = typeof deps.getOpenUrl === "function" ? deps.getOpenUrl() : null;
            if (!openUrl) {
              opened.clear();
            } else if (state.reversePort) {
              for (const serial of state.devices) {
                if (opened.has(serial)) continue;
                opened.add(serial);
                await openOnPhone(serial, openUrl);
              }
            }
            for (const serial of Array.from(opened)) {
              if (!state.devices.includes(serial)) opened.delete(serial);
            }
            if (state.stayOn) {
              for (const serial of state.devices) {
                if (stayApplied.has(serial)) continue;
                stayApplied.add(serial);
                applyStayOn(serial, true);
              }
            }
            for (const serial of Array.from(stayApplied)) {
              if (!state.devices.includes(serial)) stayApplied.delete(serial);
            }
          } else if (!adbPath) {
            state.devices = [];
            state.reversePort = null;
            state.unauthorized = 0;
            opened.clear();
            stayApplied.clear();
          }
          state.checkedAt = Date.now();
        } finally {
          busy = false;
        }
        return getState();
      }
      async function openDeck() {
        const url = typeof deps.getOpenUrl === "function" ? deps.getOpenUrl() : null;
        if (!adbPath || !url) return false;
        const list = await deviceList();
        let any = false;
        for (const serial of list.authorized) {
          const ok = await openOnPhone(serial, url);
          if (ok) any = true;
          opened.add(serial);
        }
        return any;
      }
      async function setStayOn(enabled) {
        state.stayOn = !!enabled;
        if (!adbPath) return false;
        const list = await deviceList();
        let any = false;
        for (const serial of list.authorized) {
          await applyStayOn(serial, state.stayOn);
          any = true;
          if (state.stayOn) stayApplied.add(serial);
          else stayApplied.delete(serial);
        }
        return any;
      }
      async function restoreStayOn() {
        if (!adbPath || stayApplied.size === 0) return;
        for (const serial of Array.from(stayApplied)) {
          await applyStayOn(serial, false);
        }
        stayApplied.clear();
        state.stayOn = false;
      }
      function getState() {
        return {
          adbAvailable: state.adbAvailable,
          adbSource: state.adbSource,
          devices: state.devices.slice(),
          unauthorized: state.unauthorized,
          reversePort: state.reversePort,
          reverseError: state.reverseError,
          stayOn: state.stayOn,
          tetherIps: state.tetherIps.slice(),
          checkedAt: state.checkedAt,
          // What the phone's browser should open. localhost works through adb
          // reverse; a tether address works over the USB network without adb.
          urls: (() => {
            const urls = [];
            if (state.reversePort) urls.push(`http://localhost:${state.reversePort}`);
            return urls;
          })()
        };
      }
      return {
        refresh,
        getState,
        openDeck,
        setStayOn,
        restoreStayOn,
        isAdbAvailable: () => state.adbAvailable
      };
    }
    module2.exports = { createUsbBridge: createUsbBridge2, bundledAdbPath };
  }
});

// lib/deck-auth.js
var require_deck_auth = __commonJS({
  "lib/deck-auth.js"(exports2, module2) {
    var fs2 = require("fs");
    var path2 = require("path");
    var crypto = require("crypto");
    var CODE_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";
    var CODE_LENGTH = 8;
    var COOKIE_NAME = "wd_s";
    var COOKIE_MAX_AGE_S = 365 * 24 * 60 * 60;
    var PERSIST_DELAY_MS = 2e3;
    var TOUCH_INTERVAL_MS = 60 * 1e3;
    function randomCode() {
      const limit = Math.floor(256 / CODE_ALPHABET.length) * CODE_ALPHABET.length;
      let out = "";
      while (out.length < CODE_LENGTH) {
        const bytes = crypto.randomBytes(CODE_LENGTH * 2);
        for (let i = 0; i < bytes.length && out.length < CODE_LENGTH; i++) {
          if (bytes[i] >= limit) continue;
          out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
        }
      }
      return out;
    }
    function isValidCode(value) {
      if (typeof value !== "string" || value.length !== CODE_LENGTH) return false;
      for (const ch of value) {
        if (!CODE_ALPHABET.includes(ch)) return false;
      }
      return true;
    }
    function sameCode(a, b) {
      const left = Buffer.from(String(a));
      const right = Buffer.from(String(b));
      if (left.length !== right.length) return false;
      return crypto.timingSafeEqual(left, right);
    }
    function readCookie(header, name) {
      if (!header) return null;
      for (const part of String(header).split(";")) {
        const eq = part.indexOf("=");
        if (eq < 0) continue;
        if (part.slice(0, eq).trim() !== name) continue;
        const value = part.slice(eq + 1).trim();
        return value || null;
      }
      return null;
    }
    function createDeckAuth2(deps) {
      const log2 = deps.log || (() => {
      });
      const file = path2.join(deps.stateDir, "deck.json");
      let code = null;
      let sessions = /* @__PURE__ */ new Map();
      let persistTimer = null;
      let dirty = false;
      function snapshot() {
        return {
          version: 1,
          code,
          sessions: Array.from(sessions.entries()).map(([id, s]) => [
            id,
            { createdAt: s.createdAt, lastSeenAt: s.lastSeenAt, ip: s.ip, ua: s.ua }
          ])
        };
      }
      function writeNow() {
        dirty = false;
        try {
          fs2.mkdirSync(deps.stateDir, { recursive: true });
          const body = JSON.stringify(snapshot());
          const tmp = `${file}.${process.pid}.tmp`;
          fs2.writeFileSync(tmp, body);
          fs2.renameSync(tmp, file);
        } catch (err) {
          log2("could not save deck state:", err && err.message ? err.message : String(err));
        }
      }
      function schedulePersist() {
        dirty = true;
        if (persistTimer) return;
        persistTimer = setTimeout(() => {
          persistTimer = null;
          if (dirty) writeNow();
        }, PERSIST_DELAY_MS);
        persistTimer.unref?.();
      }
      function flush() {
        if (persistTimer) {
          clearTimeout(persistTimer);
          persistTimer = null;
        }
        if (dirty) writeNow();
      }
      function load() {
        let data = null;
        try {
          data = JSON.parse(fs2.readFileSync(file, "utf8"));
        } catch {
          data = null;
        }
        if (data && isValidCode(data.code)) {
          code = data.code;
        } else {
          code = randomCode();
          log2(`deck address created: /d/${code}`);
        }
        if (data && Array.isArray(data.sessions)) {
          for (const entry of data.sessions) {
            if (!Array.isArray(entry) || entry.length !== 2) continue;
            const [id, s] = entry;
            if (typeof id !== "string" || !id || !s || typeof s !== "object") continue;
            sessions.set(id, {
              createdAt: Number(s.createdAt) || Date.now(),
              lastSeenAt: Number(s.lastSeenAt) || Date.now(),
              ip: typeof s.ip === "string" ? s.ip : "",
              ua: typeof s.ua === "string" ? s.ua : ""
            });
          }
        }
        writeNow();
      }
      load();
      function getCode() {
        return code;
      }
      function deckPath() {
        return `/d/${code}`;
      }
      function checkCode(candidate) {
        if (!code) return false;
        if (typeof candidate !== "string") return false;
        return sameCode(candidate, code);
      }
      function sessionIdFromRequest(req) {
        const id = readCookie(req.headers && req.headers.cookie, COOKIE_NAME);
        if (!id) return null;
        const session = sessions.get(id);
        if (!session) return null;
        const now = Date.now();
        if (now - session.lastSeenAt >= TOUCH_INTERVAL_MS) {
          session.lastSeenAt = now;
          schedulePersist();
        }
        return id;
      }
      function sessionFromRequest(req) {
        const id = sessionIdFromRequest(req);
        if (!id) return null;
        const s = sessions.get(id);
        return s ? { id, createdAt: s.createdAt, lastSeenAt: s.lastSeenAt, ip: s.ip, ua: s.ua } : null;
      }
      function issueSession(req) {
        const id = crypto.randomBytes(32).toString("hex");
        const now = Date.now();
        sessions.set(id, {
          createdAt: now,
          lastSeenAt: now,
          ip: deps.normalizeIp ? deps.normalizeIp(req.socket && req.socket.remoteAddress) : "",
          ua: String(req.headers && req.headers["user-agent"] || "").slice(0, 160)
        });
        schedulePersist();
        const cookie = `${COOKIE_NAME}=${id}; Path=/; Max-Age=${COOKIE_MAX_AGE_S}; HttpOnly; SameSite=Lax`;
        return { id, cookie };
      }
      function listSessions() {
        return Array.from(sessions.entries()).map(([id, s]) => ({
          id,
          createdAt: s.createdAt,
          lastSeenAt: s.lastSeenAt,
          ip: s.ip,
          ua: s.ua
        })).sort((a, b) => b.lastSeenAt - a.lastSeenAt);
      }
      function revoke(id) {
        const removed = sessions.delete(id);
        if (removed) schedulePersist();
        return removed;
      }
      function revokeAll() {
        const count = sessions.size;
        sessions.clear();
        schedulePersist();
        return count;
      }
      function rotate() {
        code = randomCode();
        const kicked = sessions.size;
        sessions.clear();
        writeNow();
        log2(`deck address replaced: /d/${code} (${kicked} device(s) disconnected)`);
        return { code, kicked };
      }
      return {
        getCode,
        deckPath,
        checkCode,
        sessionFromRequest,
        sessionIdFromRequest,
        issueSession,
        listSessions,
        revoke,
        revokeAll,
        rotate,
        flush
      };
    }
    module2.exports = { createDeckAuth: createDeckAuth2, COOKIE_NAME, isValidCode };
  }
});

// lib/control-window.js
var require_control_window = __commonJS({
  "lib/control-window.js"(exports2, module2) {
    var fs2 = require("fs");
    var os2 = require("os");
    var path2 = require("path");
    var { spawn, spawnSync } = require("child_process");
    var { log: log2, vlog: vlog2, errorMessage: errorMessage2 } = require_platform();
    var WINDOW_WIDTH = 440;
    var WINDOW_HEIGHT = 720;
    var WINDOW_SIZE = `${WINDOW_WIDTH},${WINDOW_HEIGHT}`;
    var DISABLE_VALUES = /* @__PURE__ */ new Set(["0", "off", "false", "none", "no"]);
    var MAX_SCAN_DEPTH = 4;
    var MAX_SCAN_DIRS = 260;
    var SKIP_DIR_NAMES = /* @__PURE__ */ new Set(["node_modules", ".git", "$recycle.bin", "system volume information"]);
    var BROWSER_DEFS = [
      // ---- Chromium-based -----------------------------------------------------
      {
        key: "chrome",
        engine: "chromium",
        progIds: ["ChromeHTML"],
        rels: [["Google", "Chrome", "Application", "chrome.exe"]]
      },
      {
        key: "edge",
        engine: "chromium",
        progIds: ["MSEdgeHTM"],
        rels: [["Microsoft", "Edge", "Application", "msedge.exe"]]
      },
      {
        key: "chromium",
        engine: "chromium",
        progIds: ["ChromiumHTM"],
        rels: [["Chromium", "Application", "chrome.exe"]]
      },
      {
        key: "thorium",
        engine: "chromium",
        progIds: ["ThoriumHTML"],
        rels: [
          ["Thorium", "Application", "thorium.exe"],
          ["Thorium", "Application", "chrome.exe"],
          ["Thorium", "thorium.exe"]
        ]
      },
      {
        key: "brave",
        engine: "chromium",
        progIds: ["BraveHTML"],
        rels: [["BraveSoftware", "Brave-Browser", "Application", "brave.exe"]]
      },
      {
        key: "vivaldi",
        engine: "chromium",
        progIds: ["VivaldiHTM"],
        rels: [["Vivaldi", "Application", "vivaldi.exe"]]
      },
      {
        key: "whale",
        engine: "chromium",
        progIds: ["WhaleHTML"],
        rels: [["Naver", "Naver Whale", "Application", "whale.exe"]]
      },
      {
        key: "opera",
        engine: "chromium",
        progIds: ["OperaStable"],
        rels: [
          ["Programs", "Opera", "opera.exe"],
          ["Opera", "opera.exe"]
        ]
      },
      {
        key: "opera-gx",
        engine: "chromium",
        progIds: ["OperaGXStable"],
        rels: [
          ["Programs", "Opera GX", "opera.exe"],
          ["Opera GX", "opera.exe"]
        ]
      },
      {
        key: "yandex",
        engine: "chromium",
        progIds: ["YandexBrowser"],
        rels: [["Yandex", "YandexBrowser", "Application", "browser.exe"]]
      },
      {
        key: "iron",
        engine: "chromium",
        progIds: ["IronHTML"],
        rels: [
          ["SRWare Iron", "iron.exe"],
          ["Iron", "iron.exe"]
        ]
      },
      {
        key: "slimjet",
        engine: "chromium",
        progIds: ["SlimjetHTML"],
        rels: [["Slimjet", "slimjet.exe"]]
      },
      {
        key: "supermium",
        engine: "chromium",
        progIds: ["SupermiumHTML"],
        rels: [
          ["Supermium", "supermium.exe"],
          ["Supermium", "Application", "supermium.exe"]
        ]
      },
      {
        key: "arc",
        engine: "chromium",
        progIds: ["Arc"],
        rels: [
          ["Programs", "Arc", "Arc.exe"],
          ["Arc", "Arc.exe"]
        ]
      },
      {
        key: "cent",
        engine: "chromium",
        progIds: ["CentBrowserHTML"],
        rels: [["CentBrowser", "Application", "chrome.exe"]]
      },
      // ---- Gecko-based (Firefox family) --------------------------------------
      {
        key: "firefox",
        engine: "gecko",
        progIds: ["FirefoxURL", "FirefoxHTML"],
        rels: [["Mozilla Firefox", "firefox.exe"]]
      },
      {
        key: "librewolf",
        engine: "gecko",
        progIds: ["LibreWolfURL", "LibreWolfHTML"],
        rels: [["LibreWolf", "librewolf.exe"]]
      },
      {
        key: "waterfox",
        engine: "gecko",
        progIds: ["WaterfoxURL", "WaterfoxHTML"],
        rels: [["Waterfox", "waterfox.exe"]]
      },
      {
        key: "floorp",
        engine: "gecko",
        progIds: ["FloorpURL", "FloorpHTML"],
        rels: [
          ["Floorp", "floorp.exe"],
          ["Programs", "Floorp", "floorp.exe"]
        ]
      },
      {
        key: "zen",
        engine: "gecko",
        progIds: ["ZenURL", "ZenHTML"],
        rels: [
          ["Zen Browser", "zen.exe"],
          ["Zen", "zen.exe"],
          ["Programs", "Zen Browser", "zen.exe"]
        ]
      },
      {
        key: "palemoon",
        engine: "gecko",
        progIds: ["PaleMoonURL", "PaleMoonHTML"],
        rels: [["Pale Moon", "palemoon.exe"]]
      }
    ];
    var PORTABLE_EXE_INFO = /* @__PURE__ */ new Map([
      ["chrome.exe", { rank: 0, engine: "chromium" }],
      ["chromium.exe", { rank: 0, engine: "chromium" }],
      ["msedge.exe", { rank: 1, engine: "chromium" }],
      ["thorium.exe", { rank: 2, engine: "chromium" }],
      ["brave.exe", { rank: 3, engine: "chromium" }],
      ["vivaldi.exe", { rank: 4, engine: "chromium" }],
      ["whale.exe", { rank: 5, engine: "chromium" }],
      ["opera.exe", { rank: 6, engine: "chromium" }],
      ["iron.exe", { rank: 7, engine: "chromium" }],
      ["slimjet.exe", { rank: 8, engine: "chromium" }],
      ["supermium.exe", { rank: 9, engine: "chromium" }],
      ["arc.exe", { rank: 10, engine: "chromium" }],
      ["firefox.exe", { rank: 11, engine: "gecko" }],
      ["librewolf.exe", { rank: 12, engine: "gecko" }],
      ["waterfox.exe", { rank: 13, engine: "gecko" }],
      ["floorp.exe", { rank: 14, engine: "gecko" }],
      ["zen.exe", { rank: 15, engine: "gecko" }],
      ["palemoon.exe", { rank: 16, engine: "gecko" }],
      ["mullvad-browser.exe", { rank: 17, engine: "gecko" }]
    ]);
    var BROWSER_DIR_PATTERN = /chrom|thorium|brave|vivaldi|opera|whale|iron|slimjet|supermium|firefox|librewolf|waterfox|floorp|pale.?moon|mullvad|tor.?browser|arc|cent/i;
    var GECKO_USER_PREFS = [
      'user_pref("browser.shell.checkDefaultBrowser", false);',
      'user_pref("browser.aboutwelcome.enabled", false);',
      'user_pref("trailhead.firstrun.didSeeAboutWelcome", true);',
      'user_pref("browser.startup.homepage_override.mstone", "ignore");',
      'user_pref("browser.startup.homepage_override.buildID", "ignore");',
      'user_pref("browser.startup.page", 0);',
      'user_pref("browser.sessionstore.resume_from_crash", false);',
      'user_pref("browser.tabs.warnOnClose", false);',
      'user_pref("datareporting.policy.dataSubmissionPolicyBypassNotification", true);',
      'user_pref("toolkit.telemetry.reportingpolicy.firstRun", false);',
      'user_pref("browser.uitour.enabled", false);'
    ];
    function readDefaultBrowserProgId() {
      try {
        const res = spawnSync("reg", [
          "query",
          "HKCU\\Software\\Microsoft\\Windows\\Shell\\Associations\\UrlAssociations\\http\\UserChoice",
          "/v",
          "ProgId"
        ], { encoding: "utf8", windowsHide: true, timeout: 1500 });
        if (!res || res.status !== 0 || !res.stdout) return null;
        const match = /ProgId\s+REG_SZ\s+([^\r\n]+)/i.exec(res.stdout);
        return match ? match[1].trim() : null;
      } catch {
        return null;
      }
    }
    function readProgIdCommand(progId) {
      if (typeof progId !== "string" || !/^[A-Za-z0-9._-]+$/.test(progId)) return null;
      try {
        const res = spawnSync("reg", [
          "query",
          `HKCR\\${progId}\\shell\\open\\command`,
          "/ve"
        ], { encoding: "utf8", windowsHide: true, timeout: 1500 });
        if (!res || res.status !== 0 || !res.stdout) return null;
        const match = /REG_(?:EXPAND_)?SZ\s+([^\r\n]+)/i.exec(res.stdout);
        return match ? match[1].trim() : null;
      } catch {
        return null;
      }
    }
    function browserKeyForProgId(progId) {
      if (typeof progId !== "string" || !progId) return null;
      const id = progId.trim().toLowerCase();
      for (const def of BROWSER_DEFS) {
        for (const prefix of def.progIds) {
          if (id.startsWith(prefix.toLowerCase())) return def.key;
        }
      }
      return null;
    }
    function exeFromCommand(command) {
      if (typeof command !== "string") return null;
      const s = command.trim();
      if (!s) return null;
      if (s[0] === '"') {
        const end = s.indexOf('"', 1);
        return end > 1 ? s.slice(1, end) : null;
      }
      const match = /^(.+?\.exe)(?:\s|$)/i.exec(s);
      return match ? match[1] : null;
    }
    function engineForExe(exe, key) {
      const base = path2.basename(String(exe || "")).toLowerCase();
      if (!base) return null;
      if (key) {
        const def = BROWSER_DEFS.find((d) => d.key === key);
        if (def && def.rels.some((rel) => rel[rel.length - 1].toLowerCase() === base)) return def.engine;
      }
      const info = PORTABLE_EXE_INFO.get(base);
      return info ? info.engine : null;
    }
    function processAlive(pid) {
      if (!Number.isInteger(pid) || pid <= 0) return false;
      try {
        process.kill(pid, 0);
        return true;
      } catch (err) {
        return !!(err && err.code === "EPERM");
      }
    }
    function createControlWindow2(deps = {}) {
      const platform = deps.platform || process.platform;
      const env = deps.env || process.env;
      const spawnFn = deps.spawn || spawn;
      const fsImpl = deps.fs || fs2;
      const isAlive = deps.isProcessAlive || processAlive;
      const killProcess = deps.killProcess || ((pid) => process.kill(pid));
      const queryDefaultBrowser = deps.queryDefaultBrowser || readDefaultBrowserProgId;
      const queryProgIdCommand = deps.queryProgIdCommand || readProgIdCommand;
      let tracked = null;
      function stateDir() {
        if (env.LOCALAPPDATA) return path2.join(env.LOCALAPPDATA, "BitgaramWebDeck");
        if (platform === "win32" && env.APPDATA) return path2.join(env.APPDATA, "BitgaramWebDeck");
        const home = env.HOME || os2.homedir();
        return home ? path2.join(home, ".config", "BitgaramWebDeck") : path2.join(os2.tmpdir(), "BitgaramWebDeck");
      }
      function stateFile() {
        return path2.join(stateDir(), "control-window.json");
      }
      function chromiumProfileDir() {
        return path2.join(stateDir(), "control-profile");
      }
      function geckoProfileDir(key) {
        const suffix = key && key !== "firefox" ? `-${key}` : "";
        return path2.join(stateDir(), `control-profile-firefox${suffix}`);
      }
      function prepareGeckoProfile(dir) {
        try {
          fsImpl.mkdirSync(dir, { recursive: true });
        } catch {
        }
        try {
          fsImpl.writeFileSync(path2.join(dir, "user.js"), GECKO_USER_PREFS.join("\n") + "\n", "utf8");
        } catch {
        }
      }
      function autoOpenEnabled() {
        const raw = typeof env.WEBDECK_OPEN_CONTROL === "string" ? env.WEBDECK_OPEN_CONTROL.trim().toLowerCase() : "";
        return !DISABLE_VALUES.has(raw);
      }
      function userHome() {
        return env.USERPROFILE || env.HOME || os2.homedir();
      }
      function listSubdirs(dir) {
        try {
          return fsImpl.readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => path2.join(dir, entry.name));
        } catch {
          return [];
        }
      }
      function dirExists(dir) {
        try {
          return !!fsImpl.statSync(dir).isDirectory();
        } catch {
          return false;
        }
      }
      function findPortableExecutables() {
        const roots = [];
        const seen = /* @__PURE__ */ new Set();
        const addRoot = (dir) => {
          if (!dir) return;
          const key = dir.toLowerCase();
          if (seen.has(key)) return;
          seen.add(key);
          if (dirExists(dir)) roots.push(dir);
        };
        const home = userHome();
        const portableAppsRoots = [];
        if (env.SystemDrive) portableAppsRoots.push(path2.join(env.SystemDrive, "PortableApps"));
        else portableAppsRoots.push("C:\\PortableApps");
        for (const letter of "DEFGHIJKLMNOPQRSTUVWXYZ") portableAppsRoots.push(`${letter}:\\PortableApps`);
        if (home) portableAppsRoots.push(path2.join(home, "PortableApps"));
        if (env.LOCALAPPDATA) portableAppsRoots.push(path2.join(env.LOCALAPPDATA, "PortableApps"));
        if (env.APPDATA) portableAppsRoots.push(path2.join(env.APPDATA, "PortableApps"));
        for (const pa of portableAppsRoots) {
          for (const sub of listSubdirs(pa)) {
            if (BROWSER_DIR_PATTERN.test(path2.basename(sub))) addRoot(sub);
          }
        }
        if (home) {
          addRoot(path2.join(home, "Chromium"));
          addRoot(path2.join(home, "chromium"));
          addRoot(path2.join(home, "Thorium"));
          addRoot(path2.join(home, "thorium"));
          addRoot(path2.join(home, "Firefox"));
          addRoot(path2.join(home, "firefox"));
          addRoot(path2.join(home, "Portable"));
          addRoot(path2.join(home, "portable"));
          for (const sub of listSubdirs(path2.join(home, "Downloads"))) {
            if (BROWSER_DIR_PATTERN.test(path2.basename(sub))) addRoot(sub);
          }
        }
        if (env.LOCALAPPDATA) {
          addRoot(path2.join(env.LOCALAPPDATA, "Chromium"));
          addRoot(path2.join(env.LOCALAPPDATA, "Thorium"));
        }
        if (env.SystemDrive) {
          addRoot(path2.join(env.SystemDrive, "Chromium"));
          addRoot(path2.join(env.SystemDrive, "Thorium"));
        }
        const found = [];
        for (const start of roots) {
          const queue = [{ dir: start, depth: 0 }];
          let visited = 0;
          while (queue.length > 0 && visited < MAX_SCAN_DIRS) {
            const { dir, depth } = queue.shift();
            let entries;
            try {
              entries = fsImpl.readdirSync(dir, { withFileTypes: true });
            } catch {
              continue;
            }
            visited += 1;
            for (const entry of entries) {
              const full = path2.join(dir, entry.name);
              if (entry.isDirectory()) {
                if (depth < MAX_SCAN_DEPTH && !SKIP_DIR_NAMES.has(entry.name.toLowerCase())) {
                  queue.push({ dir: full, depth: depth + 1 });
                }
              } else if (entry.isFile()) {
                const info = PORTABLE_EXE_INFO.get(entry.name.toLowerCase());
                if (info) found.push({ path: full, rank: info.rank, engine: info.engine });
              }
            }
          }
        }
        const pathValue = env.PATH || env.Path || "";
        for (const dir of String(pathValue).split(";")) {
          const clean = dir.trim();
          if (!clean) continue;
          let entries;
          try {
            entries = fsImpl.readdirSync(clean, { withFileTypes: true });
          } catch {
            continue;
          }
          for (const entry of entries) {
            if (!entry.isFile()) continue;
            const info = PORTABLE_EXE_INFO.get(entry.name.toLowerCase());
            if (info) found.push({ path: path2.join(clean, entry.name), rank: info.rank, engine: info.engine });
          }
        }
        found.sort((a, b) => a.rank - b.rank || a.path.localeCompare(b.path));
        return found.map((entry) => ({ path: entry.path, engine: entry.engine, key: null }));
      }
      function installedCandidates() {
        const out = [];
        if (env.WEBDECK_BROWSER_EXE) {
          out.push({
            path: env.WEBDECK_BROWSER_EXE,
            engine: engineForExe(env.WEBDECK_BROWSER_EXE, null) || "chromium",
            key: null
          });
        }
        if (platform !== "win32") return out;
        const roots = [env.ProgramFiles, env["ProgramFiles(x86)"], env.LOCALAPPDATA].filter(Boolean);
        const pushDef = (def) => {
          for (const rel of def.rels) {
            for (const root of roots) {
              out.push({ path: path2.join(root, ...rel), engine: def.engine, key: def.key });
            }
          }
        };
        let progId = null;
        try {
          progId = queryDefaultBrowser();
        } catch {
          progId = null;
        }
        const defaultKey = browserKeyForProgId(progId);
        if (progId) {
          try {
            const exe = exeFromCommand(queryProgIdCommand(progId));
            const engine = exe ? engineForExe(exe, defaultKey) : null;
            if (exe && engine) out.push({ path: exe, engine, key: defaultKey });
          } catch {
          }
        }
        if (defaultKey) {
          const preferred = BROWSER_DEFS.find((def) => def.key === defaultKey);
          if (preferred) pushDef(preferred);
        }
        for (const def of BROWSER_DEFS) {
          if (def.key === defaultKey) continue;
          pushDef(def);
        }
        const deduped = [];
        const keys = /* @__PURE__ */ new Set();
        for (const candidate of out) {
          const key = String(candidate.path).toLowerCase();
          if (keys.has(key)) continue;
          keys.add(key);
          deduped.push(candidate);
        }
        return deduped;
      }
      function firstExisting(candidates) {
        for (const candidate of candidates) {
          if (!candidate || !candidate.path) continue;
          try {
            if (fsImpl.existsSync(candidate.path)) return candidate;
          } catch {
          }
        }
        return null;
      }
      function findBrowser() {
        const installed = firstExisting(installedCandidates());
        if (installed) return installed;
        if (platform !== "win32") return null;
        return firstExisting(findPortableExecutables());
      }
      function readState() {
        try {
          const data = JSON.parse(fsImpl.readFileSync(stateFile(), "utf8"));
          if (!data || typeof data !== "object") return null;
          const pid = Number(data.pid);
          const port = Number(data.port);
          if (!Number.isInteger(pid) || pid <= 0 || !Number.isInteger(port)) return null;
          return {
            pid,
            port,
            exe: typeof data.exe === "string" ? data.exe : "",
            watcherPid: Number(data.watcherPid) || 0
          };
        } catch {
          return null;
        }
      }
      function writeState(entry) {
        try {
          fsImpl.mkdirSync(stateDir(), { recursive: true });
          const payload = {
            pid: entry.pid,
            port: entry.port,
            watcherPid: 0,
            exe: entry.exe,
            startedAt: (/* @__PURE__ */ new Date()).toISOString()
          };
          const tmp = `${stateFile()}.${process.pid}.tmp`;
          fsImpl.writeFileSync(tmp, JSON.stringify(payload), "utf8");
          fsImpl.renameSync(tmp, stateFile());
        } catch (err) {
          vlog2("could not save control window state:", errorMessage2(err));
        }
      }
      function clearStateFor(pid) {
        try {
          const cur = readState();
          if (cur && cur.pid === pid) fsImpl.unlinkSync(stateFile());
        } catch {
        }
      }
      function openDefaultBrowser(url) {
        try {
          let cmd;
          let args;
          if (platform === "win32") {
            cmd = "cmd.exe";
            args = ["/c", "start", "", url];
          } else if (platform === "darwin") {
            cmd = "open";
            args = [url];
          } else {
            cmd = "xdg-open";
            args = [url];
          }
          const child = spawnFn(cmd, args, { detached: true, stdio: "ignore", windowsHide: true });
          child.on?.("error", () => {
          });
          child.unref?.();
          log2(`control page opened in default browser -> ${url}`);
          return true;
        } catch (err) {
          log2("could not open control page in default browser:", errorMessage2(err));
          return false;
        }
      }
      function open(port) {
        if (!autoOpenEnabled()) {
          vlog2("control window auto-open disabled by WEBDECK_OPEN_CONTROL");
          return false;
        }
        if (!Number.isInteger(port) || port <= 0) return false;
        const existing = readState();
        if (existing && existing.port === port && isAlive(existing.pid)) {
          tracked = existing;
          vlog2(`control window already open (pid ${existing.pid})`);
          return false;
        }
        const url = `http://127.0.0.1:${port}/`;
        const browser = findBrowser();
        if (!browser) return openDefaultBrowser(url);
        let child;
        try {
          if (browser.engine === "gecko") {
            const profile = geckoProfileDir(browser.key);
            prepareGeckoProfile(profile);
            child = spawnFn(browser.path, [
              "--new-instance",
              "--profile",
              profile,
              "--new-window",
              url,
              "--width",
              String(WINDOW_WIDTH),
              "--height",
              String(WINDOW_HEIGHT)
            ], { detached: true, stdio: "ignore" });
          } else {
            try {
              fsImpl.mkdirSync(chromiumProfileDir(), { recursive: true });
            } catch {
            }
            child = spawnFn(browser.path, [
              `--app=${url}`,
              `--user-data-dir=${chromiumProfileDir()}`,
              `--window-size=${WINDOW_SIZE}`,
              "--no-first-run",
              "--no-default-browser-check",
              "--disable-sync"
            ], { detached: true, stdio: "ignore" });
          }
          if (!child || !Number.isInteger(child.pid)) return false;
          child.on?.("error", () => {
          });
          child.unref?.();
        } catch (err) {
          log2("could not open control window:", errorMessage2(err));
          return false;
        }
        tracked = { pid: child.pid, port, exe: browser.path };
        writeState(tracked);
        log2(`control window opened -> ${url} (${path2.basename(browser.path)}, ${browser.engine}, pid ${child.pid})`);
        return true;
      }
      function close() {
        const entry = tracked;
        tracked = null;
        if (!entry) return false;
        clearStateFor(entry.pid);
        if (!isAlive(entry.pid)) return false;
        try {
          killProcess(entry.pid);
          vlog2(`closed control window (pid ${entry.pid})`);
          return true;
        } catch (err) {
          vlog2("could not close control window:", errorMessage2(err));
          return false;
        }
      }
      return {
        open,
        close,
        autoOpenEnabled,
        isOpen: () => !!(tracked && isAlive(tracked.pid)),
        getTracked: () => tracked ? { ...tracked } : null,
        findBrowser,
        findBrowserExe: () => {
          const found = findBrowser();
          return found ? found.path : null;
        }
      };
    }
    module2.exports = {
      createControlWindow: createControlWindow2,
      WINDOW_SIZE,
      WINDOW_WIDTH,
      WINDOW_HEIGHT,
      BROWSER_DEFS,
      processAlive,
      browserKeyForProgId,
      exeFromCommand,
      engineForExe
    };
  }
});

// plugin.js
var http = require("http");
var fs = require("fs");
var fsp = fs.promises;
var os = require("os");
var path = require("path");
var { WebSocket } = require_ws();
var { envPort, log, vlog, errorMessage, generateQrSvg, getLocalIPv4s } = require_platform();
var { createOpenDeckAdapter } = require_opendeck();
var { createPhoneTransport } = require_phone();
var { createUsbBridge } = require_usb();
var { createDeckAuth } = require_deck_auth();
var { createControlWindow } = require_control_window();
var PLUGIN_VERSION = "1.0.0";
var CONTROL_ACTION_UUID = "com.bitgaram.webdeck.control";
var DEVICE_ID = "bitgaram-webdeck-1";
var DEVICE_NAME = "Bitgaram WebDeck";
var DEFAULT_ROWS = 3;
var DEFAULT_COLUMNS = 5;
var MIN_ROWS = 1;
var MAX_ROWS = 8;
var MIN_COLUMNS = 1;
var MAX_COLUMNS = 8;
var MIN_KEY_SCALE = 50;
var MAX_KEY_SCALE = 200;
var KEY_SCALE_STEP = 10;
var LABEL_MAX_LENGTH = 24;
var WEB_PORT = envPort("WEBDECK_PORT", 3e3);
var CONTROL_PORT = envPort("WEBDECK_CONTROL_PORT", 3001);
var HEARTBEAT_MS = 5e3;
var HEARTBEAT_MISS_LIMIT = 3;
var CLIENT_RATE_WINDOW_MS = 1e3;
var CLIENT_RATE_LIMIT = 240;
var CLIENT_MAX_BUFFERED_BYTES = 2 * 1024 * 1024;
var ROOT = __dirname;
var STATE_DIR = (() => {
  const appData = process.env.APPDATA;
  if (appData) return path.join(appData, "BitgaramWebDeck");
  const home = process.env.HOME || os.homedir();
  return home ? path.join(home, ".config", "BitgaramWebDeck") : path.join(ROOT, ".webdeck-state");
})();
var INSTANCE_LOCK_FILE = path.join(STATE_DIR, "instance.lock");
var INSTANCE_LOCK_STALE_MS = 3e4;
var INSTANCE_LOCK_TICK_MS = 5e3;
var LISTEN_TIMEOUT_MS = 8e3;
var HTTP_HEADERS_TIMEOUT_MS = 2e4;
var HTTP_REQUEST_TIMEOUT_MS = 3e4;
var HTTP_KEEPALIVE_TIMEOUT_MS = 3e4;
var WEB_INDEX = path.join(ROOT, "web", "index.html");
var PI_INDEX = path.join(ROOT, "pi", "index.html");
var APP_ICON = path.join(ROOT, "icons", "app.svg");
var PLUGIN_ICON = path.join(ROOT, "icons", "plugin.svg");
var CONFIG_FILE = resolveConfigFile();
function resolveConfigFile() {
  const override = process.env.WEBDECK_CONFIG_FILE;
  if (typeof override === "string") {
    const value = override.trim();
    if (!value || value === "0" || /^(none|off|false)$/i.test(value)) return null;
    return path.resolve(value);
  }
  return path.join(STATE_DIR, "layout.json");
}
var odPort = 0;
var odPluginUUID = "";
var odRegisterEvent = "registerPlugin";
var odInfo = null;
var shuttingDown = false;
var brightness = 100;
var LAYOUT_VERSION = 2;
var PAGE_NAME_MAX_LENGTH = 24;
var DEVICE_ID_PREFIX = "bitgaram-webdeck-";
var keyScale = 100;
var pages = [];
var activePageId = null;
var nextDeviceSeq = 1;
var activeDeviceId = DEVICE_ID;
var deviceRows = DEFAULT_ROWS;
var deviceColumns = DEFAULT_COLUMNS;
var slotCount = deviceRows * deviceColumns;
var keyOrder = identityOrder(slotCount);
var keyLabels = new Array(slotCount).fill(null);
var slotsByDevice = /* @__PURE__ */ new Map();
var slots = makeEmptySlots();
buildInitialPages();
activatePageGlobals(pages[0]);
loadStoredConfig();
var phoneClients = /* @__PURE__ */ new Map();
var controlServer = null;
var controlPort = CONTROL_PORT;
var controlWindow = createControlWindow({ env: process.env });
var qrCache = { url: null, svg: null };
function identityOrder(count) {
  const out = new Array(count);
  for (let i = 0; i < count; i++) out[i] = i;
  return out;
}
function parseLayoutInt(value, min, max) {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}
function clampLayoutInt(value, min, max, fallback) {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}
function isValidOrder(order, count) {
  if (!Array.isArray(order) || order.length !== count) return false;
  const seen = new Uint8Array(count);
  for (const pos of order) {
    if (!Number.isInteger(pos) || pos < 0 || pos >= count || seen[pos]) return false;
    seen[pos] = 1;
  }
  return true;
}
function normalizeLabel(value) {
  if (typeof value !== "string") return null;
  const collapsed = value.replace(/\s+/g, " ").trim();
  if (!collapsed) return null;
  return Array.from(collapsed).slice(0, LABEL_MAX_LENGTH).join("");
}
function normalizeLabels(raw, count) {
  const out = new Array(count).fill(null);
  if (Array.isArray(raw)) {
    for (let i = 0; i < count && i < raw.length; i++) out[i] = normalizeLabel(raw[i]);
  }
  return out;
}
function isValidKeyScale(value) {
  return Number.isInteger(value) && value >= MIN_KEY_SCALE && value <= MAX_KEY_SCALE && (value - MIN_KEY_SCALE) % KEY_SCALE_STEP === 0;
}
function layoutLimits() {
  return {
    minRows: MIN_ROWS,
    maxRows: MAX_ROWS,
    minColumns: MIN_COLUMNS,
    maxColumns: MAX_COLUMNS,
    minScale: MIN_KEY_SCALE,
    maxScale: MAX_KEY_SCALE,
    scaleStep: KEY_SCALE_STEP,
    labelMaxLength: LABEL_MAX_LENGTH,
    nameMaxLength: PAGE_NAME_MAX_LENGTH
  };
}
function pageDeviceId(seq) {
  return DEVICE_ID_PREFIX + seq;
}
function normalizePageName(value, fallback) {
  if (typeof value !== "string") return fallback || null;
  const collapsed = value.replace(/\s+/g, " ").trim();
  if (!collapsed) return fallback || null;
  return Array.from(collapsed).slice(0, PAGE_NAME_MAX_LENGTH).join("");
}
var pageIdSeq = 0;
function makePageId() {
  let id;
  do {
    pageIdSeq += 1;
    id = "pg" + Date.now().toString(36) + pageIdSeq.toString(36);
  } while (findPage(id));
  return id;
}
function findPage(pageId) {
  if (typeof pageId !== "string") return null;
  return pages.find((p) => p.id === pageId) || null;
}
function getActivePage() {
  return findPage(activePageId) || pages[0] || null;
}
function pageSummaries() {
  return pages.map((p) => ({ id: p.id, name: p.name }));
}
function nextDefaultPageName() {
  const used = new Set(pages.map((p) => p.name));
  let n = 1;
  while (used.has("\uD398\uC774\uC9C0 " + n)) n += 1;
  return "\uD398\uC774\uC9C0 " + n;
}
function allocateDeviceId() {
  let seq = Math.max(1, nextDeviceSeq);
  let id = pageDeviceId(seq);
  while (pages.some((p) => p.deviceId === id)) {
    seq += 1;
    id = pageDeviceId(seq);
  }
  nextDeviceSeq = seq + 1;
  return id;
}
function buildInitialPages() {
  pages = [{
    id: "p1",
    name: "\uD398\uC774\uC9C0 1",
    deviceId: DEVICE_ID,
    rows: DEFAULT_ROWS,
    columns: DEFAULT_COLUMNS,
    order: identityOrder(DEFAULT_ROWS * DEFAULT_COLUMNS),
    labels: new Array(DEFAULT_ROWS * DEFAULT_COLUMNS).fill(null)
  }];
  activePageId = "p1";
  nextDeviceSeq = 2;
}
function createPageRecord(opts) {
  const rows = clampLayoutInt(opts && opts.rows, MIN_ROWS, MAX_ROWS, DEFAULT_ROWS);
  const columns = clampLayoutInt(opts && opts.columns, MIN_COLUMNS, MAX_COLUMNS, DEFAULT_COLUMNS);
  const count = rows * columns;
  return {
    id: makePageId(),
    name: normalizePageName(opts && opts.name, nextDefaultPageName()),
    deviceId: allocateDeviceId(),
    rows,
    columns,
    order: identityOrder(count),
    labels: new Array(count).fill(null)
  };
}
function activatePageGlobals(page) {
  if (!page) return;
  activePageId = page.id;
  activeDeviceId = page.deviceId;
  deviceRows = page.rows;
  deviceColumns = page.columns;
  slotCount = deviceRows * deviceColumns;
  keyOrder = page.order;
  keyLabels = page.labels;
  slots = ensureDeviceSlots(page);
}
function ensureDeviceSlots(page) {
  const count = page.rows * page.columns;
  let cached = slotsByDevice.get(page.deviceId);
  if (!Array.isArray(cached) || cached.length !== count) {
    cached = Array.from({ length: count }, emptySlot);
    slotsByDevice.set(page.deviceId, cached);
  }
  return cached;
}
function ensureDeviceCache(deviceId) {
  if (!deviceId || deviceId === activeDeviceId) return slots;
  const page = pages.find((p) => p.deviceId === deviceId);
  if (!page) return null;
  return ensureDeviceSlots(page);
}
function saveActivePageState() {
  const page = findPage(activePageId);
  if (!page) return;
  page.rows = deviceRows;
  page.columns = deviceColumns;
  page.order = keyOrder;
  page.labels = keyLabels;
  slotsByDevice.set(page.deviceId, slots);
}
function normalizePageList(rawPages, rawNextSeq) {
  const result = [];
  const usedIds = /* @__PURE__ */ new Set();
  const usedDevices = /* @__PURE__ */ new Set();
  let nextSeq = Number.isInteger(Number(rawNextSeq)) && Number(rawNextSeq) >= 1 ? Math.floor(Number(rawNextSeq)) : 1;
  if (Array.isArray(rawPages)) {
    for (let i = 0; i < rawPages.length; i++) {
      const raw = rawPages[i];
      if (!raw || typeof raw !== "object") continue;
      let id = typeof raw.id === "string" && raw.id.trim() ? raw.id.trim().slice(0, 64) : "";
      if (!id || usedIds.has(id)) {
        let n = i + 1;
        do {
          id = "pg" + n;
          n += 1;
        } while (usedIds.has(id));
      }
      usedIds.add(id);
      const rows = clampLayoutInt(raw.rows, MIN_ROWS, MAX_ROWS, DEFAULT_ROWS);
      const columns = clampLayoutInt(raw.columns, MIN_COLUMNS, MAX_COLUMNS, DEFAULT_COLUMNS);
      const count = rows * columns;
      let deviceId = typeof raw.deviceId === "string" && raw.deviceId.startsWith(DEVICE_ID_PREFIX) ? raw.deviceId : "";
      if (deviceId && usedDevices.has(deviceId)) deviceId = "";
      if (deviceId) usedDevices.add(deviceId);
      const m = /^bitgaram-webdeck-(\d+)$/.exec(deviceId);
      if (m) nextSeq = Math.max(nextSeq, Number(m[1]) + 1);
      result.push({
        id,
        name: normalizePageName(raw.name, "\uD398\uC774\uC9C0"),
        deviceId,
        rows,
        columns,
        order: isValidOrder(raw.order, count) ? raw.order.slice() : identityOrder(count),
        labels: normalizeLabels(raw.labels, count)
      });
    }
  }
  if (result.length === 0) {
    let id = "p1";
    let n = 1;
    while (usedIds.has(id)) {
      n += 1;
      id = "p" + n;
    }
    result.unshift({
      id,
      name: "\uD398\uC774\uC9C0 1",
      deviceId: "",
      rows: DEFAULT_ROWS,
      columns: DEFAULT_COLUMNS,
      order: identityOrder(DEFAULT_ROWS * DEFAULT_COLUMNS),
      labels: new Array(DEFAULT_ROWS * DEFAULT_COLUMNS).fill(null)
    });
  }
  for (const page of result) {
    if (page.deviceId) continue;
    let candidate;
    do {
      candidate = pageDeviceId(nextSeq);
      nextSeq += 1;
    } while (usedDevices.has(candidate));
    page.deviceId = candidate;
    usedDevices.add(candidate);
  }
  pages = result;
  activePageId = result[0].id;
  nextDeviceSeq = Math.max(nextSeq, 1);
  if (!findPage(activePageId)) {
    activePageId = pages[0] ? pages[0].id : null;
  }
  for (const page of pages) {
    const m = /^bitgaram-webdeck-(\d+)$/.exec(page.deviceId);
    if (m) nextDeviceSeq = Math.max(nextDeviceSeq, Number(m[1]) + 1);
  }
  while (pages.some((p) => p.deviceId === pageDeviceId(nextDeviceSeq))) nextDeviceSeq += 1;
}
function loadStoredConfig() {
  if (!CONFIG_FILE) return;
  let raw;
  try {
    raw = fs.readFileSync(CONFIG_FILE, "utf8");
  } catch {
    return;
  }
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    log("ignoring unreadable layout config:", CONFIG_FILE);
    return;
  }
  if (!data || typeof data !== "object") return;
  const scale = Number(data.keyScale);
  if (isValidKeyScale(scale)) keyScale = scale;
  if (Array.isArray(data.pages)) {
    normalizePageList(data.pages, data.nextDeviceSeq);
    const storedActive = typeof data.activePageId === "string" ? findPage(data.activePageId) : null;
    const active = storedActive || pages[0];
    if (!storedActive && data.activePageId) log(`saved active page "${data.activePageId}" not found; using "${active.name}"`);
    activatePageGlobals(active);
    log(`loaded layout config v2: ${pages.length} page(s), active "${active.name}" (${active.deviceId}, ${deviceColumns}x${deviceRows}), size ${keyScale}%`);
    return;
  }
  const legacyRows = clampLayoutInt(data.rows, MIN_ROWS, MAX_ROWS, DEFAULT_ROWS);
  const legacyColumns = clampLayoutInt(data.columns, MIN_COLUMNS, MAX_COLUMNS, DEFAULT_COLUMNS);
  const count = legacyRows * legacyColumns;
  pages = [{
    id: "p1",
    name: "\uD398\uC774\uC9C0 1",
    deviceId: DEVICE_ID,
    rows: legacyRows,
    columns: legacyColumns,
    order: isValidOrder(data.order, count) ? data.order.slice() : identityOrder(count),
    labels: normalizeLabels(data.labels, count)
  }];
  activePageId = "p1";
  nextDeviceSeq = 2;
  activatePageGlobals(pages[0]);
  log(`migrated layout config v1: ${deviceColumns}x${deviceRows}, ${slotCount} keys, size ${keyScale}%`);
}
function writeLayoutConfigNow() {
  if (!CONFIG_FILE) return true;
  try {
    saveActivePageState();
    fs.mkdirSync(path.dirname(CONFIG_FILE), { recursive: true });
    const payload = {
      version: LAYOUT_VERSION,
      keyScale,
      activePageId,
      nextDeviceSeq,
      pages: pages.map((p) => ({
        id: p.id,
        name: p.name,
        deviceId: p.deviceId,
        rows: p.rows,
        columns: p.columns,
        order: p.order,
        labels: p.labels
      }))
    };
    const tmp = `${CONFIG_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(payload, null, 2), "utf8");
    fs.renameSync(tmp, CONFIG_FILE);
    return true;
  } catch (err) {
    vlog("could not save layout config:", errorMessage(err));
    return false;
  }
}
var layoutSaveTimer = null;
var LAYOUT_SAVE_DELAY_MS = 250;
function persistLayoutConfig(options) {
  if (!CONFIG_FILE) return;
  const immediate = !!(options && options.immediate);
  saveActivePageState();
  if (immediate) {
    flushLayoutConfig();
    return;
  }
  if (layoutSaveTimer) return;
  layoutSaveTimer = setTimeout(() => {
    layoutSaveTimer = null;
    writeLayoutConfigNow();
  }, LAYOUT_SAVE_DELAY_MS);
  layoutSaveTimer.unref?.();
}
function flushLayoutConfig() {
  if (layoutSaveTimer) {
    clearTimeout(layoutSaveTimer);
    layoutSaveTimer = null;
  }
  writeLayoutConfigNow();
}
function emptySlot() {
  return { image: null, title: "", titleParameters: null, state: 0, actionUuid: null, exists: false };
}
function makeEmptySlots() {
  return Array.from({ length: slotCount }, emptySlot);
}
function toPosition(value) {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isInteger(n) && n >= 0 && n < slotCount ? n : null;
}
function toPositionFor(deviceId, value) {
  if (!deviceId || deviceId === activeDeviceId) return toPosition(value);
  const page = pages.find((p) => p.deviceId === deviceId);
  const count = page ? page.rows * page.columns : (slotsByDevice.get(deviceId) || []).length;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isInteger(n) && n >= 0 && n < count ? n : null;
}
function columnsFor(deviceId) {
  if (deviceId && deviceId !== activeDeviceId) {
    const page = pages.find((p) => p.deviceId === deviceId);
    if (page) return page.columns;
  }
  return deviceColumns;
}
function nonEmptyString(value) {
  return typeof value === "string" && value.length > 0 ? value : null;
}
function normalizeIp(ip) {
  if (typeof ip !== "string") return "";
  return ip.startsWith("::ffff:") ? ip.slice(7) : ip;
}
var od = createOpenDeckAdapter({
  port: () => odPort,
  pluginUUID: () => odPluginUUID,
  registerEvent: () => odRegisterEvent,
  deviceName: DEVICE_NAME,
  isServerOn: () => phone.isServerOn(),
  getActivePage,
  prepareDevice: (page) => ensureDeviceSlots(page),
  onEvent: handleOpenDeckEvent,
  onClosed: () => shutdown("opendeck-closed", 0),
  onUnreachable: () => shutdown("opendeck-unreachable", 1)
});
function buildStateMessage() {
  saveActivePageState();
  return {
    type: "state",
    device: activeDeviceId,
    activePageId,
    pages: pageSummaries(),
    rows: deviceRows,
    columns: deviceColumns,
    slots,
    brightness,
    keyScale,
    order: keyOrder,
    labels: keyLabels,
    limits: layoutLimits()
  };
}
function buildLayoutMessage() {
  saveActivePageState();
  return {
    type: "layout",
    device: activeDeviceId,
    activePageId,
    pages: pageSummaries(),
    rows: deviceRows,
    columns: deviceColumns,
    keyScale,
    order: keyOrder,
    labels: keyLabels,
    limits: layoutLimits()
  };
}
function broadcastLayout() {
  broadcast(buildLayoutMessage());
}
function sendToClient(ws, message) {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(message));
  } catch {
  }
}
function broadcast(message) {
  if (phoneClients.size === 0) return;
  if (pendingSlotUpdates && message.type !== "slot" && message.type !== "slots") {
    flushSlotUpdates();
  }
  let payload;
  try {
    payload = JSON.stringify(message);
  } catch {
    return;
  }
  for (const ws of phoneClients.keys()) {
    if (ws.readyState !== WebSocket.OPEN) continue;
    if (ws.bufferedAmount > CLIENT_MAX_BUFFERED_BYTES) {
      continue;
    }
    try {
      ws.send(payload);
    } catch {
    }
  }
}
function sameTitleParameters(a, b) {
  if (a === b) return true;
  if (!a || !b) return false;
  for (const key in a) if (a[key] !== b[key]) return false;
  for (const key in b) if (!(key in a)) return false;
  return true;
}
var SLOT_BATCH_LIMIT = 64;
var pendingSlotUpdates = null;
var slotFlushScheduled = false;
var SLOT_FIELDS = ["image", "title", "titleParameters", "state", "actionUuid", "exists"];
function slotPatch(cur, next) {
  let patch = null;
  for (const field of SLOT_FIELDS) {
    const a = cur ? cur[field] : void 0;
    const b = next[field];
    const same = field === "titleParameters" ? sameTitleParameters(a, b) : a === b;
    if (same) continue;
    if (!patch) patch = {};
    patch[field] = b;
  }
  return patch;
}
function setSlot(position, next) {
  const patch = slotPatch(slots[position], next);
  if (!patch) return;
  slots[position] = next;
  queueSlotUpdate(position, patch);
}
function queueSlotUpdate(position, patch) {
  if (phoneClients.size === 0) return;
  if (!pendingSlotUpdates) pendingSlotUpdates = /* @__PURE__ */ new Map();
  const existing = pendingSlotUpdates.get(position);
  pendingSlotUpdates.set(position, existing ? Object.assign(existing, patch) : patch);
  if (slotFlushScheduled) return;
  slotFlushScheduled = true;
  setImmediate(flushSlotUpdates);
}
function flushSlotUpdates() {
  slotFlushScheduled = false;
  const pending = pendingSlotUpdates;
  pendingSlotUpdates = null;
  if (!pending || pending.size === 0) return;
  if (pending.size === 1) {
    const [position, patch] = pending.entries().next().value;
    broadcast({ type: "slot", position, patch });
    return;
  }
  const updates = [];
  for (const [position, patch] of pending) {
    updates.push({ position, patch });
    if (updates.length >= SLOT_BATCH_LIMIT) {
      broadcast({ type: "slots", updates });
      updates.length = 0;
    }
  }
  if (updates.length > 0) broadcast({ type: "slots", updates });
}
function resetSlots(broadcastChange) {
  pendingSlotUpdates = null;
  slots = makeEmptySlots();
  slotsByDevice.set(activeDeviceId, slots);
  if (broadcastChange && phoneClients.size > 0) broadcast(buildStateMessage());
}
function applyResizeLayout(nextRows, nextColumns, reason) {
  saveActivePageState();
  const oldCount = slotCount;
  const nextCount = nextRows * nextColumns;
  deviceRows = nextRows;
  deviceColumns = nextColumns;
  slotCount = nextCount;
  let nextOrder = keyOrder.slice();
  if (nextCount > oldCount) {
    for (let p = oldCount; p < nextCount; p++) nextOrder.push(p);
  } else if (nextCount < oldCount) {
    nextOrder = nextOrder.filter((p) => p < nextCount);
  }
  keyOrder = isValidOrder(nextOrder, nextCount) ? nextOrder : identityOrder(nextCount);
  keyLabels = normalizeLabels(keyLabels.slice(0, nextCount), nextCount);
  slots = makeEmptySlots();
  slotsByDevice.set(activeDeviceId, slots);
  saveActivePageState();
  const active = getActivePage();
  log(`deck resized -> ${deviceColumns}x${deviceRows} (${slotCount} keys) on "${active ? active.name : activePageId}" via ${reason}`);
  persistLayoutConfig({ immediate: true });
  if (od.isReady()) od.reregisterActive();
  broadcast(buildStateMessage());
}
function resetLayoutAll(reason) {
  saveActivePageState();
  const wasRegistered = od.registeredCount() > 0;
  const staleDevices = pages.map((p) => ({ name: p.name, deviceId: p.deviceId }));
  for (const page of staleDevices) od.unregisterPage(page);
  od.unregisterAll();
  keyScale = 100;
  slotsByDevice.clear();
  pages = [{
    id: "p1",
    name: "\uD398\uC774\uC9C0 1",
    deviceId: DEVICE_ID,
    rows: DEFAULT_ROWS,
    columns: DEFAULT_COLUMNS,
    order: identityOrder(DEFAULT_ROWS * DEFAULT_COLUMNS),
    labels: new Array(DEFAULT_ROWS * DEFAULT_COLUMNS).fill(null)
  }];
  activePageId = "p1";
  nextDeviceSeq = Math.max(nextDeviceSeq, 2);
  activatePageGlobals(pages[0]);
  log(`deck layout reset -> ${deviceColumns}x${deviceRows} (${slotCount} keys), single page, via ${reason}`);
  persistLayoutConfig({ immediate: true });
  if (wasRegistered) od.registerActive();
  broadcast(buildStateMessage());
}
function switchToPage(pageId, reason) {
  const next = findPage(pageId);
  if (!next) return false;
  if (next.id === activePageId) return false;
  saveActivePageState();
  activatePageGlobals(next);
  od.registerActive();
  log(`page switch -> "${next.name}" (${next.deviceId}) via ${reason}`);
  persistLayoutConfig({ immediate: true });
  broadcast(buildStateMessage());
  return true;
}
function createRootPage(name, reason) {
  saveActivePageState();
  const page = createPageRecord({
    name,
    rows: deviceRows,
    columns: deviceColumns
  });
  pages.push(page);
  log(`page created -> "${page.name}" (${page.deviceId}) via ${reason}`);
  switchToPage(page.id, reason);
  return page;
}
function duplicatePage(pageId, reason) {
  const source = findPage(pageId);
  if (!source) return null;
  saveActivePageState();
  const clone = createPageRecord({
    name: source.name + " \uBCF5\uC0AC",
    rows: source.rows,
    columns: source.columns
  });
  clone.order = isValidOrder(source.order, source.rows * source.columns) ? source.order.slice() : identityOrder(clone.rows * clone.columns);
  clone.labels = normalizeLabels(source.labels, clone.rows * clone.columns);
  pages.push(clone);
  log(`page duplicated -> "${clone.name}" (${clone.deviceId}) from "${source.name}" via ${reason}`);
  switchToPage(clone.id, reason);
  return clone;
}
function moveRootPage(pageId, targetIndex) {
  const from = pages.findIndex((p) => p.id === pageId);
  if (from < 0) return false;
  const to = Math.max(0, Math.min(pages.length - 1, targetIndex));
  if (to === from) return false;
  const [moved] = pages.splice(from, 1);
  pages.splice(to, 0, moved);
  persistLayoutConfig({ immediate: true });
  broadcastLayout();
  return true;
}
function renamePage(pageId, name) {
  const page = findPage(pageId);
  if (!page) return false;
  const nextName = normalizePageName(name, null);
  if (!nextName || nextName === page.name) return false;
  page.name = nextName;
  od.reregisterPage(page);
  persistLayoutConfig({ immediate: true });
  broadcastLayout();
  return true;
}
function deletePageById(pageId, reason) {
  const target = findPage(pageId);
  if (!target) return false;
  if (pages.length <= 1) return false;
  saveActivePageState();
  const deletingActive = target.id === activePageId;
  const wasActiveDevice = od.registeredCount() > 0;
  od.unregisterPage(target);
  slotsByDevice.delete(target.deviceId);
  pages = pages.filter((p) => p.id !== target.id);
  let replacement = null;
  if (deletingActive) {
    replacement = pages[0] || null;
    if (replacement) {
      activatePageGlobals(replacement);
      if (wasActiveDevice) od.registerActive();
    }
  }
  log(`page deleted -> "${target.name}" (${target.deviceId})${deletingActive && replacement ? `; active -> "${replacement.name}"` : ""} via ${reason}`);
  persistLayoutConfig({ immediate: true });
  broadcast(buildStateMessage());
  return true;
}
function handlePhoneLayoutMessage(msg, client) {
  const reason = `phone #${client.id}`;
  switch (msg.type) {
    case "resize": {
      const nextRows = parseLayoutInt(msg.rows, MIN_ROWS, MAX_ROWS);
      const nextColumns = parseLayoutInt(msg.columns, MIN_COLUMNS, MAX_COLUMNS);
      if (nextRows === null || nextColumns === null) return;
      if (nextRows === deviceRows && nextColumns === deviceColumns) return;
      applyResizeLayout(nextRows, nextColumns, reason);
      return;
    }
    case "keyScale": {
      const nextScale = parseLayoutInt(msg.keyScale, MIN_KEY_SCALE, MAX_KEY_SCALE);
      if (nextScale === null || !isValidKeyScale(nextScale) || nextScale === keyScale) return;
      keyScale = nextScale;
      persistLayoutConfig();
      broadcastLayout();
      return;
    }
    case "swapKeys": {
      const a = parseLayoutInt(msg.a, 0, Math.max(0, slotCount - 1));
      const b = parseLayoutInt(msg.b, 0, Math.max(0, slotCount - 1));
      if (a === null || b === null || a === b) return;
      const tmp = keyOrder[a];
      keyOrder[a] = keyOrder[b];
      keyOrder[b] = tmp;
      persistLayoutConfig();
      broadcastLayout();
      return;
    }
    case "setLabel": {
      const position = parseLayoutInt(msg.position, 0, Math.max(0, slotCount - 1));
      if (position === null) return;
      if (msg.label !== null && msg.label !== void 0 && typeof msg.label !== "string") return;
      const label = normalizeLabel(msg.label);
      if (keyLabels[position] === label) return;
      keyLabels[position] = label;
      persistLayoutConfig();
      broadcastLayout();
      return;
    }
    case "switchPage": {
      if (typeof msg.pageId !== "string") return;
      switchToPage(msg.pageId, reason);
      return;
    }
    case "createPage": {
      const name = typeof msg.name === "string" ? msg.name : void 0;
      createRootPage(name, reason);
      return;
    }
    case "renamePage": {
      if (typeof msg.pageId !== "string") return;
      if (typeof msg.name !== "string") return;
      renamePage(msg.pageId, msg.name);
      return;
    }
    case "movePage": {
      if (typeof msg.pageId !== "string") return;
      const target = parseLayoutInt(msg.index, 0, Math.max(0, pages.length - 1));
      if (target === null) return;
      moveRootPage(msg.pageId, target);
      return;
    }
    case "duplicatePage": {
      if (typeof msg.pageId !== "string") return;
      duplicatePage(msg.pageId, reason);
      return;
    }
    case "deletePage": {
      if (typeof msg.pageId !== "string") return;
      deletePageById(msg.pageId, reason);
      return;
    }
    case "resetAll": {
      resetLayoutAll(reason);
      return;
    }
    default:
      return;
  }
}
function resolveSlotTarget(ev, options = {}) {
  const ctx = ev.context;
  let position = null;
  let deviceId = typeof ev.device === "string" ? ev.device : null;
  if (ctx && typeof ctx === "object") {
    if (Number(ctx.index) > 0) return null;
    if (ctx.controller && ctx.controller !== "Keypad") return null;
    if (ctx.device) deviceId = ctx.device;
    position = toPositionFor(deviceId, ctx.position);
  } else if (typeof ctx === "string" && ctx.length > 0) {
    const parts = ctx.split(".");
    if (parts.length >= 5) {
      const index = Number(parts[parts.length - 1]);
      const controller = parts[parts.length - 3];
      if (index > 0) return null;
      if (controller !== "Keypad") return null;
      if (parts[0]) deviceId = parts[0];
      position = toPositionFor(deviceId, parts[parts.length - 2]);
    }
  }
  if (deviceId && !od.isRegistered(deviceId)) return null;
  if (position === null && options.allowCoordinates && ev.payload && ev.payload.coordinates) {
    const row = Number(ev.payload.coordinates.row);
    const column = Number(ev.payload.coordinates.column);
    const columns = columnsFor(deviceId);
    if (Number.isInteger(row) && Number.isInteger(column) && row >= 0 && column >= 0 && column < columns) {
      position = toPositionFor(deviceId, row * columns + column);
    }
  }
  if (position === null) return null;
  return { deviceId: deviceId || activeDeviceId, position };
}
function setSlotFor(deviceId, position, next) {
  if (deviceId === activeDeviceId) {
    setSlot(position, next);
    return;
  }
  let cached = slotsByDevice.get(deviceId);
  if (!Array.isArray(cached)) {
    const page = pages.find((p) => p.deviceId === deviceId);
    if (!page) return;
    cached = ensureDeviceSlots(page);
  }
  if (position < 0 || position >= cached.length) return;
  cached[position] = next;
}
function handleOpenDeckEvent(ev) {
  switch (ev.event) {
    case "setImage":
      onSetImage(ev);
      break;
    case "setTitle":
      onSetTitle(ev);
      break;
    case "titleParametersDidChange":
      onTitleParametersDidChange(ev);
      break;
    case "setState":
      onSetState(ev);
      break;
    case "willAppear":
      onWillAppear(ev);
      break;
    case "willDisappear":
      onWillDisappear(ev);
      break;
    case "setBrightness":
      onSetBrightness(ev);
      break;
    case "keyUp":
      if (ev.action === CONTROL_ACTION_UUID && !(ev.payload && ev.payload.isInMultiAction)) {
        log("control action pressed");
        phone.toggle().catch((err) => log("control action toggle failed:", errorMessage(err)));
      }
      break;
    case "deviceDidConnect":
      if (ev.device === activeDeviceId) log("OpenDeck confirmed virtual device connection");
      break;
    default:
      vlog("event:", ev.event);
      break;
  }
}
function onSetImage(ev) {
  if (ev.context === void 0 && (ev.device !== void 0 || ev.position !== void 0)) {
    const deviceId2 = typeof ev.device === "string" ? ev.device : activeDeviceId;
    if (!od.isRegistered(deviceId2)) return;
    if (ev.controller && ev.controller !== "Keypad") return;
    const deviceCache = ensureDeviceCache(deviceId2);
    const image2 = nonEmptyString(ev.image);
    if (ev.position === null || ev.position === void 0) {
      if (!image2) {
        if (deviceId2 === activeDeviceId) resetSlots(true);
        else if (Array.isArray(deviceCache)) deviceCache.fill(emptySlot());
      }
      return;
    }
    const position2 = toPositionFor(deviceId2, ev.position);
    if (position2 === null) return;
    if (!image2) {
      setSlotFor(deviceId2, position2, emptySlot());
      return;
    }
    const cur2 = Array.isArray(deviceCache) ? deviceCache[position2] : null;
    if (cur2 && cur2.image === image2) return;
    setSlotFor(deviceId2, position2, { ...cur2 || emptySlot(), image: image2, exists: true });
    if (deviceId2 === activeDeviceId) vlog(`setImage slot ${position2} (${Math.round(image2.length / 1024)} KB)`);
    return;
  }
  const target = resolveSlotTarget(ev);
  if (!target) return;
  const { deviceId, position } = target;
  const payload = ev.payload || {};
  const image = nonEmptyString(payload.image);
  const cur = deviceId === activeDeviceId ? slots[position] : (slotsByDevice.get(deviceId) || [])[position] || emptySlot();
  const next = { ...cur, image, exists: true };
  if (Number.isInteger(payload.state)) next.state = payload.state;
  if (typeof ev.action === "string") next.actionUuid = ev.action;
  setSlotFor(deviceId, position, next);
}
function onTitleParametersDidChange(ev) {
  const target = resolveSlotTarget(ev, { allowCoordinates: true });
  if (!target) return;
  const { deviceId, position } = target;
  const payload = ev.payload || {};
  const cur = deviceId === activeDeviceId ? slots[position] : (slotsByDevice.get(deviceId) || [])[position] || emptySlot();
  const next = {
    ...cur,
    exists: true,
    title: typeof payload.title === "string" ? payload.title : "",
    titleParameters: payload.titleParameters && typeof payload.titleParameters === "object" ? payload.titleParameters : null
  };
  if (Number.isInteger(payload.state)) next.state = payload.state;
  if (typeof ev.action === "string") next.actionUuid = ev.action;
  setSlotFor(deviceId, position, next);
}
function onSetTitle(ev) {
  const target = resolveSlotTarget(ev);
  if (!target) return;
  const { deviceId, position } = target;
  const payload = ev.payload || {};
  const cur = deviceId === activeDeviceId ? slots[position] : (slotsByDevice.get(deviceId) || [])[position] || emptySlot();
  const next = { ...cur, exists: true, title: typeof payload.title === "string" ? payload.title : "" };
  if (payload.titleParameters && typeof payload.titleParameters === "object") next.titleParameters = payload.titleParameters;
  if (Number.isInteger(payload.state)) next.state = payload.state;
  if (typeof ev.action === "string") next.actionUuid = ev.action;
  setSlotFor(deviceId, position, next);
}
function onSetState(ev) {
  const target = resolveSlotTarget(ev);
  if (!target) return;
  const { deviceId, position } = target;
  const state = ev.payload && Number.isInteger(ev.payload.state) ? ev.payload.state : 0;
  const cur = deviceId === activeDeviceId ? slots[position] : (slotsByDevice.get(deviceId) || [])[position] || emptySlot();
  const next = { ...cur, state };
  if (typeof ev.action === "string") next.actionUuid = ev.action;
  setSlotFor(deviceId, position, next);
}
function onWillAppear(ev) {
  const target = resolveSlotTarget(ev);
  if (!target) return;
  const { deviceId, position } = target;
  const cur = deviceId === activeDeviceId ? slots[position] : (slotsByDevice.get(deviceId) || [])[position] || emptySlot();
  const action = typeof ev.action === "string" ? ev.action : null;
  const switched = action !== null && cur.actionUuid !== null && cur.actionUuid !== action;
  const next = {
    ...switched ? emptySlot() : cur,
    exists: true,
    actionUuid: action || cur.actionUuid
  };
  if (ev.payload && Number.isInteger(ev.payload.state)) next.state = ev.payload.state;
  setSlotFor(deviceId, position, next);
}
function onWillDisappear(ev) {
  const target = resolveSlotTarget(ev);
  if (!target) return;
  setSlotFor(target.deviceId, target.position, emptySlot());
}
function onSetBrightness(ev) {
  if (ev.device && ev.device !== activeDeviceId) return;
  const value = Number(ev.brightness);
  if (!Number.isFinite(value)) return;
  brightness = Math.max(0, Math.min(100, Math.round(value)));
  broadcast({ type: "brightness", brightness });
}
var deckAuth = createDeckAuth({
  log,
  stateDir: STATE_DIR,
  normalizeIp
});
var phone = createPhoneTransport({
  clients: phoneClients,
  config: {
    webPort: WEB_PORT,
    controlPort: () => controlPort,
    webIndex: WEB_INDEX,
    appIcon: APP_ICON,
    webDir: path.join(ROOT, "web"),
    heartbeatMs: HEARTBEAT_MS,
    heartbeatMissLimit: HEARTBEAT_MISS_LIMIT,
    clientRateWindowMs: CLIENT_RATE_WINDOW_MS,
    clientRateLimit: CLIENT_RATE_LIMIT,
    clientMaxBufferedBytes: CLIENT_MAX_BUFFERED_BYTES,
    listenTimeoutMs: LISTEN_TIMEOUT_MS,
    httpHeadersTimeoutMs: HTTP_HEADERS_TIMEOUT_MS,
    httpRequestTimeoutMs: HTTP_REQUEST_TIMEOUT_MS,
    httpKeepAliveTimeoutMs: HTTP_KEEPALIVE_TIMEOUT_MS
  },
  isShuttingDown: () => shuttingDown,
  getActiveDeviceId: () => activeDeviceId,
  toPosition,
  normalizeIp,
  buildStateMessage,
  sendToClient,
  handleLayoutMessage: handlePhoneLayoutMessage,
  resetSlots,
  getStatus,
  registerActive: () => od.registerActive(),
  sendToOpenDeck: (msg) => od.send(msg),
  unregisterAll: () => od.unregisterAll(),
  // Phone "PC 서버 끄기" asks the whole plugin to exit, which ends WebDeck.exe
  // (the launcher waits on this process) and closes the control page.
  shutdownPlugin: (reason) => shutdown(reason || "phone-request"),
  // Deck address gate. The phone page is served only to a device that arrived
  // through /d/<code> (or already holds the cookie it issued).
  checkDeckCode: (code) => deckAuth.checkCode(code),
  issueSession: (req) => deckAuth.issueSession(req),
  hasSession: (req) => !!deckAuth.sessionFromRequest(req),
  getSessionId: (req) => {
    const s = deckAuth.sessionFromRequest(req);
    return s ? s.id : null;
  },
  getLocalIPv4s,
  log,
  vlog,
  errorMessage
});
var usbBridge = createUsbBridge({
  log,
  getPort: () => phone.getPort(),
  getIfaces: () => os.networkInterfaces(),
  adbDir: path.join(ROOT, "runtime", "adb"),
  // URL the phone's browser should open. Only while the phone server is on, so
  // plugging a cable into a stopped deck never lands on a dead page.
  getOpenUrl: () => {
    if (!phone.isServerOn()) return null;
    return `http://localhost:${phone.getPort()}${deckAuth.deckPath()}`;
  }
});
function closePhoneClients(sessionId, reason) {
  const list = Array.from(phoneClients.entries());
  for (const [ws, client] of list) {
    if (sessionId && client.sessionId !== sessionId) continue;
    try {
      ws.send(JSON.stringify({ type: "revoked" }));
    } catch {
    }
    try {
      ws.close(4401, reason || "revoked");
    } catch {
      try {
        ws.terminate();
      } catch {
      }
    }
  }
}
var usbTimer = null;
var USB_REFRESH_MS = 1500;
function startUsbWatch() {
  if (usbTimer) return;
  usbTimer = setInterval(() => {
    usbBridge.refresh(false).catch((err) => log("usb refresh failed:", errorMessage(err)));
  }, USB_REFRESH_MS);
  usbTimer.unref?.();
  usbBridge.refresh(true).catch((err) => log("usb refresh failed:", errorMessage(err)));
}
function stopUsbWatch() {
  if (usbTimer) {
    clearInterval(usbTimer);
    usbTimer = null;
  }
}
function baseHeaders(extra) {
  return {
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    ...extra
  };
}
function sendJson(res, status, obj, extra) {
  if (res.headersSent || res.writableEnded) return;
  const body = Buffer.from(JSON.stringify(obj), "utf8");
  res.writeHead(status, baseHeaders({ "Content-Type": "application/json; charset=utf-8", "Content-Length": body.length, ...extra }));
  res.end(body);
}
async function sendFile(res, filePath, contentType, headOnly, extra) {
  if (res.headersSent || res.writableEnded) return;
  let data;
  try {
    data = await fsp.readFile(filePath);
  } catch {
    sendJson(res, 404, { ok: false, error: "not found" }, extra);
    return;
  }
  if (res.headersSent || res.writableEnded) return;
  res.writeHead(200, baseHeaders({ "Content-Type": contentType, "Content-Length": data.length, ...extra }));
  res.end(headOnly ? void 0 : data);
}
function getStatus() {
  const ips = getLocalIPv4s();
  const port = phone.getPort();
  const deckPath = deckAuth.deckPath();
  const urls = ips.map((ip) => `http://${ip}:${port}${deckPath}`);
  const url = urls[0] || null;
  let qrSvg = null;
  if (url) {
    if (qrCache.url !== url) {
      try {
        qrCache = { url, svg: generateQrSvg(url) };
      } catch (err) {
        log("QR generation failed:", errorMessage(err));
        qrCache = { url, svg: null };
      }
    }
    qrSvg = qrCache.svg;
  }
  return {
    ok: !phone.getLastError(),
    name: DEVICE_NAME,
    version: PLUGIN_VERSION,
    serverOn: phone.isServerOn(),
    starting: phone.isStarting(),
    clients: phoneClients.size,
    deviceRegistered: od.isDeviceRegistered(),
    opendeckConnected: od.isReady(),
    rows: deviceRows,
    columns: deviceColumns,
    keyScale,
    activePageId,
    pages: pageSummaries(),
    deviceId: activeDeviceId,
    port: phone.getPort(),
    preferredPort: WEB_PORT,
    controlPort,
    ips,
    url,
    urls,
    // The address itself, so the control page can show it and offer "copy" and
    // "new address" without ever needing to parse it back out of a URL.
    deckCode: deckAuth.getCode(),
    deckPath,
    plainUrls: ips.map((ip) => `http://${ip}:${port}`),
    sessions: deckAuth.listSessions(),
    qrSvg,
    usb: getUsbStatus(),
    brightness,
    lastError: phone.getLastError()
  };
}
function getUsbStatus() {
  const usb = usbBridge.getState();
  const deckPath = deckAuth.deckPath();
  const tetherUrls = usb.tetherIps.map((ip) => `http://${ip}:${phone.getPort()}${deckPath}`);
  const localhostUrls = usb.urls.map((u) => u + deckPath);
  return {
    adbAvailable: usb.adbAvailable,
    adbSource: usb.adbSource,
    devices: usb.devices.length,
    unauthorized: usb.unauthorized,
    serials: usb.devices,
    reversePort: usb.reversePort,
    reverseError: usb.reverseError,
    stayOn: usb.stayOn,
    tetherIps: usb.tetherIps,
    localhostUrls,
    tetherUrls,
    active: !!(usb.reversePort || tetherUrls.length),
    checkedAt: usb.checkedAt
  };
}
function isLoopbackHost(hostHeader) {
  return /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i.test(String(hostHeader || ""));
}
function isAllowedOrigin(origin) {
  if (!origin) return true;
  return /^(https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?|tauri:\/\/localhost|https?:\/\/tauri\.localhost)$/i.test(origin);
}
async function handleControlHttp(req, res) {
  if (!isLoopbackHost(req.headers.host)) {
    sendJson(res, 403, { ok: false, error: "forbidden host" });
    return;
  }
  const origin = req.headers.origin;
  if (!isAllowedOrigin(origin)) {
    sendJson(res, 403, { ok: false, error: "forbidden origin" });
    return;
  }
  const cors = origin ? {
    "Access-Control-Allow-Origin": origin,
    Vary: "Origin",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Private-Network": "true"
  } : {};
  let pathname = "/";
  try {
    pathname = new URL(req.url, "http://127.0.0.1").pathname;
  } catch {
    sendJson(res, 400, { ok: false, error: "bad request" }, cors);
    return;
  }
  const method = req.method || "GET";
  if (method === "OPTIONS") {
    res.writeHead(204, baseHeaders({ ...cors, "Access-Control-Max-Age": "600" }));
    res.end();
    return;
  }
  if (method === "GET" || method === "HEAD") {
    if (pathname === "/" || pathname === "/index.html") {
      await sendFile(res, PI_INDEX, "text/html; charset=utf-8", method === "HEAD", cors);
      return;
    }
    if (pathname === "/api/status") {
      if (method === "HEAD") {
        res.writeHead(200, baseHeaders({ "Content-Type": "application/json; charset=utf-8", ...cors }));
        res.end();
      } else {
        sendJson(res, 200, getStatus(), cors);
      }
      return;
    }
    if (pathname === "/favicon.ico") {
      await sendFile(res, PLUGIN_ICON, "image/svg+xml", method === "HEAD", cors);
      return;
    }
    sendJson(res, 404, { ok: false, error: "not found" }, cors);
    return;
  }
  if (method === "POST") {
    req.resume();
    if (pathname === "/api/server/on") {
      const status = await phone.start("api");
      sendJson(res, 200, status, cors);
      return;
    }
    if (pathname === "/api/server/off") {
      const status = await phone.stop("api");
      sendJson(res, 200, status, cors);
      return;
    }
    if (pathname === "/api/server/toggle") {
      const status = await phone.toggle();
      sendJson(res, 200, status, cors);
      return;
    }
    if (pathname === "/api/devices/register") {
      od.registerActive();
      sendJson(res, 200, getStatus(), cors);
      return;
    }
    if (pathname === "/api/usb/refresh") {
      try {
        await usbBridge.refresh(true);
      } catch (err) {
        log("usb refresh failed:", errorMessage(err));
      }
      sendJson(res, 200, getStatus(), cors);
      return;
    }
    if (pathname === "/api/usb/open") {
      try {
        await usbBridge.openDeck();
      } catch (err) {
        log("usb open failed:", errorMessage(err));
      }
      sendJson(res, 200, getStatus(), cors);
      return;
    }
    if (pathname === "/api/usb/stay-on") {
      let on = false;
      try {
        on = new URL(req.url, "http://127.0.0.1").searchParams.get("on") === "1";
      } catch {
      }
      try {
        await usbBridge.setStayOn(on);
      } catch (err) {
        log("usb stay-on failed:", errorMessage(err));
      }
      sendJson(res, 200, getStatus(), cors);
      return;
    }
    if (pathname === "/api/deck/rotate") {
      try {
        deckAuth.rotate();
      } catch (err) {
        log("address rotation failed:", errorMessage(err));
        sendJson(res, 500, { ok: false, error: "rotate failed" }, cors);
        return;
      }
      closePhoneClients(null, "address-rotated");
      sendJson(res, 200, getStatus(), cors);
      return;
    }
    if (pathname === "/api/deck/revoke") {
      let id = "";
      try {
        const u = new URL(req.url, "http://127.0.0.1");
        id = u.searchParams.get("id") || "";
      } catch {
      }
      const removed = id ? deckAuth.revoke(id) : false;
      if (removed) closePhoneClients(id, "device-revoked");
      sendJson(res, 200, getStatus(), cors);
      return;
    }
    if (pathname === "/api/deck/revoke-all") {
      const count = deckAuth.revokeAll();
      if (count > 0) closePhoneClients(null, "all-revoked");
      sendJson(res, 200, getStatus(), cors);
      return;
    }
    if (pathname === "/api/shutdown") {
      sendJson(res, 200, { ...getStatus(), shuttingDown: true }, cors);
      setTimeout(() => {
        shutdown("control-request", 0).catch((err) => log("control shutdown failed:", errorMessage(err)));
      }, 80);
      return;
    }
    if (pathname === "/api/server/shutdown") {
      const status = await phone.stop("api-shutdown");
      sendJson(res, 200, status, cors);
      return;
    }
    sendJson(res, 404, { ok: false, error: "not found" }, cors);
    return;
  }
  sendJson(res, 405, { ok: false, error: "method not allowed" }, { ...cors, Allow: "GET, POST, HEAD, OPTIONS" });
}
function createControlServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      handleControlHttp(req, res).catch((err) => {
        log("control request failed:", errorMessage(err));
        try {
          sendJson(res, 500, { ok: false, error: "internal error" });
        } catch {
        }
      });
    });
    server.on("clientError", (err, socket) => {
      try {
        socket.destroy();
      } catch {
      }
    });
    let port = CONTROL_PORT;
    let attempts = 0;
    const listen = () => {
      const onError = (err) => {
        server.removeListener("error", onError);
        if (err && err.code === "EADDRINUSE" && attempts < 9) {
          attempts += 1;
          port += 1;
          listen();
        } else {
          reject(err);
        }
      };
      server.once("error", onError);
      server.listen({ port, host: "127.0.0.1", exclusive: true }, () => {
        server.removeListener("error", onError);
        controlPort = port;
        resolve(server);
      });
    };
    listen();
  });
}
var INSTANCE_TOKEN = Math.random().toString(36).slice(2) + Date.now().toString(36);
var lockHeartbeatTimer = null;
function readInstanceLock() {
  try {
    const raw = fs.readFileSync(INSTANCE_LOCK_FILE, "utf8").trim();
    if (!raw) return null;
    if (raw.startsWith("{")) {
      const parsed = JSON.parse(raw);
      return {
        pid: Number(parsed.pid),
        token: String(parsed.token || ""),
        updatedAt: Number(parsed.updatedAt) || 0
      };
    }
    let updatedAt = 0;
    try {
      updatedAt = fs.statSync(INSTANCE_LOCK_FILE).mtimeMs;
    } catch {
    }
    return { pid: Number(raw), token: "", updatedAt };
  } catch {
    return null;
  }
}
function writeInstanceLock() {
  fs.mkdirSync(STATE_DIR, { recursive: true });
  const body = JSON.stringify({ pid: process.pid, token: INSTANCE_TOKEN, updatedAt: Date.now() });
  const tmp = `${INSTANCE_LOCK_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, body, "utf8");
  fs.renameSync(tmp, INSTANCE_LOCK_FILE);
}
function startLockHeartbeat() {
  stopLockHeartbeat();
  lockHeartbeatTimer = setInterval(() => {
    try {
      const held = readInstanceLock();
      if (held && held.token !== INSTANCE_TOKEN && held.pid !== process.pid) return;
      writeInstanceLock();
    } catch (err) {
      vlog("could not refresh instance lock:", errorMessage(err));
    }
  }, INSTANCE_LOCK_TICK_MS);
  lockHeartbeatTimer.unref?.();
}
function stopLockHeartbeat() {
  if (lockHeartbeatTimer) {
    clearInterval(lockHeartbeatTimer);
    lockHeartbeatTimer = null;
  }
}
function isProcessAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0 || pid === process.pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err && err.code === "EPERM";
  }
}
function claimInstanceLock() {
  const held = readInstanceLock();
  if (held && Date.now() - held.updatedAt < INSTANCE_LOCK_STALE_MS && isProcessAlive(held.pid)) {
    return { ok: false, pid: held.pid };
  }
  try {
    writeInstanceLock();
  } catch (err) {
    vlog("could not write instance lock:", errorMessage(err));
    return { ok: true, pid: process.pid };
  }
  startLockHeartbeat();
  return { ok: true, pid: process.pid };
}
function releaseInstanceLock() {
  stopLockHeartbeat();
  try {
    const held = readInstanceLock();
    if (held && held.pid === process.pid && held.token === INSTANCE_TOKEN) fs.unlinkSync(INSTANCE_LOCK_FILE);
  } catch {
  }
}
async function shutdown(reason, code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  log(`shutting down (${reason})`);
  releaseInstanceLock();
  stopUsbWatch();
  controlWindow.close();
  await usbBridge.restoreStayOn().catch((err) => vlog("usb stay-on restore failed:", errorMessage(err)));
  try {
    deckAuth.flush();
  } catch {
  }
  phone.stopHeartbeat();
  flushLayoutConfig();
  od.unregisterAll();
  od.close();
  if (phoneClients.size > 0) {
    broadcast({ type: "server-off" });
  }
  await phone.stop("shutdown").catch((err) => vlog("stop during shutdown failed:", errorMessage(err)));
  await new Promise((resolve) => setTimeout(resolve, 40));
  if (controlServer) {
    try {
      controlServer.closeAllConnections?.();
    } catch {
    }
    try {
      controlServer.close();
    } catch {
    }
    controlServer = null;
  }
  setTimeout(() => process.exit(code), 60);
}
function parseArgs(argv) {
  const names = {
    "-port": "port",
    "--port": "port",
    "-pluginUUID": "pluginUUID",
    "--pluginUUID": "pluginUUID",
    "-registerEvent": "registerEvent",
    "--registerEvent": "registerEvent",
    "-info": "info",
    "--info": "info"
  };
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const token = String(argv[i]);
    const eq = token.indexOf("=");
    if (eq > 0 && names[token.slice(0, eq)]) {
      out[names[token.slice(0, eq)]] = token.slice(eq + 1);
      continue;
    }
    if (names[token]) {
      out[names[token]] = argv[i + 1];
      i += 1;
    }
  }
  return out;
}
async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const port = Number(args.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535 || !args.pluginUUID || !args.registerEvent) {
    console.error("Usage: node plugin.js -port <port> -pluginUUID <uuid> -registerEvent <event> -info <json>");
    process.exit(1);
  }
  odPort = port;
  odPluginUUID = String(args.pluginUUID);
  odRegisterEvent = String(args.registerEvent);
  if (args.info) {
    try {
      odInfo = JSON.parse(String(args.info));
    } catch {
      odInfo = null;
    }
  }
  for (const signal of ["SIGINT", "SIGTERM", "SIGBREAK", "SIGHUP"]) {
    try {
      process.on(signal, () => {
        shutdown(signal, 0);
      });
    } catch {
    }
  }
  process.on("exit", () => {
    try {
      controlWindow.close();
    } catch {
    }
  });
  process.on("uncaughtException", (err) => {
    log("uncaughtException:", err && err.stack ? err.stack : String(err));
  });
  process.on("unhandledRejection", (err) => {
    log("unhandledRejection:", err && err.stack ? err.stack : String(err));
  });
  const lock = claimInstanceLock();
  if (!lock.ok) {
    log(`another WebDeck instance is already running (pid ${lock.pid}); exiting`);
    process.exit(0);
  }
  try {
    controlServer = await createControlServer();
  } catch (err) {
    log(`WARNING: local control page could not start on 127.0.0.1:${CONTROL_PORT} (${errorMessage(err)})`);
  }
  startUsbWatch();
  log(`Bitgaram WebDeck v${PLUGIN_VERSION} starting`);
  log(`  OpenDeck socket : ws://127.0.0.1:${odPort}  (plugin uuid: ${odPluginUUID})`);
  log(`  Phone web server: http://0.0.0.0:${phone.getPort()}  -> ${phone.isServerOn() ? "ON" : "OFF"} (starts OFF; switch on from the control window)`);
  log(`  Control page    : http://127.0.0.1:${controlPort}/`);
  if (odInfo && odInfo.application && odInfo.application.version) {
    log(`  OpenDeck        : v${odInfo.application.version}`);
  }
  od.connect(1);
  if (controlServer) {
    try {
      controlWindow.open(controlPort);
    } catch (err) {
      log("could not open control window:", errorMessage(err));
    }
  }
}
if (require.main === module) {
  main();
}
module.exports = {
  main,
  shutdown,
  generateQrSvg,
  getLocalIPv4s,
  // exported for tests / tooling
  DEVICE_ID,
  DEFAULT_ROWS,
  DEFAULT_COLUMNS,
  get ROWS() {
    return deviceRows;
  },
  get COLUMNS() {
    return deviceColumns;
  },
  get SLOT_COUNT() {
    return slotCount;
  },
  get PORT() {
    return phone.getPort();
  },
  WEB_PORT,
  CONTROL_PORT
};
