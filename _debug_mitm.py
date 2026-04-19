import asyncio
import traceback
from mitm.tenhou import start_proxy

async def main():
    try:
        await start_proxy('127.0.0.1', 7880)
    except Exception as e:
        print('EXCEPTION:', repr(e))
        traceback.print_exc()

asyncio.run(main())
