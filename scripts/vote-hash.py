#!/usr/bin/env python3
"""Generate a court commitment locally using the court's case domain."""
import argparse
import getpass
import hashlib
import secrets

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("domain")
parser.add_argument("address")
parser.add_argument("vote", type=int, choices=(1, 2, 3))
parser.add_argument("--reason", help="Prompts privately if omitted")
parser.add_argument("--salt", help="Generates a fresh random salt if omitted")
args = parser.parse_args()
reason = args.reason if args.reason is not None else getpass.getpass("Reason: ")
salt = args.salt if args.salt is not None else secrets.token_hex(32)
if not reason.strip() or len(reason) > 280 or not 16 <= len(salt.encode()) <= 128:
    parser.error("Use a reason of 1–280 characters and a salt of 16–128 bytes.")
parts = (args.domain, args.address, str(args.vote), reason, salt)
values = [value.encode("utf-8") for value in parts]
preimage = b"".join(str(len(value)).encode() + b":" + value for value in values)
print(hashlib.sha256(preimage).hexdigest())
if args.salt is None:
    print("Salt:", salt)
