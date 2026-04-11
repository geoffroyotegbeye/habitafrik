import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text

async def run():
    e = create_async_engine('postgresql+asyncpg://habitafrik:habitafrik123@localhost:5435/habitafrik')
    async with e.connect() as c:
        r = await c.execute(text('SELECT email, password_hash FROM users'))
        for row in r:
            h = row[1]
            print(f"email={row[0]} | hash={repr(h)} | len={len(h) if h else 0}")

asyncio.run(run())
