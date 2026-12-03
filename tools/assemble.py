#!/usr/bin/env python3
"""Concatenate tools/src/p1.js .. p4.js into app.js, then regenerate sw.js."""
import os, glob, subprocess, sys
H = os.path.dirname(os.path.abspath(__file__))
open(os.path.join(H, "..", "app.js"), "w").write("".join(open(f).read() for f in sorted(glob.glob(os.path.join(H, "src", "p*.js")))))
subprocess.run([sys.executable, os.path.join(H, "make_sw.py")], check=True)
