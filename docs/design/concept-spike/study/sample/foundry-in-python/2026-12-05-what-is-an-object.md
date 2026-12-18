---
title: What is an object, really?
date: 2026-12-05
focus: Model the world
adds:
  - Model the world / Object types
  - Model the world / Properties
  - Model the world / Identity
decision: An object needs a stable id before it needs properties.
next:
  - Model the world / Links
sample: true
---
Tried the obvious version first: a Python `dataclass` per object type.

```python
@dataclass
class Aircraft:
    tail_number: str
    model: str
```

It broke as soon as two data sources described the same aircraft with different spellings. The fix is not more fields. It is a **separate idea of identity**: which records are the same thing.

| Piece | Question it answers |
|---|---|
| Object type | What kind of thing is this? |
| Property | What do we know about it? |
| Identity | Is this the same thing as that? |
