import logging
from datetime import datetime

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from core.auth import decode_access_token, AccessTokenError
from core.database import get_db
from core.websocket import ws_manager
from services.messages import MessagesService

logger = logging.getLogger(__name__)

router = APIRouter(tags=["websocket"])


@router.websocket("/ws/messages/{user_id}")
async def websocket_messages(
    user_id: str,
    websocket: WebSocket,
    db: AsyncSession = Depends(get_db),
):
    # Authentification via token en query param
    token = websocket.query_params.get("token")
    if not token:
        await websocket.close(code=4001, reason="Token manquant")
        return

    try:
        payload = decode_access_token(token)
        token_user_id = payload.get("sub")
        if token_user_id != user_id:
            await websocket.close(code=4003, reason="Non autorisé")
            return
    except AccessTokenError:
        await websocket.close(code=4001, reason="Token invalide")
        return

    await ws_manager.connect(user_id, websocket)
    try:
        while True:
            # Réception d'un message entrant
            data = await websocket.receive_json()

            if data.get("type") != "message":
                continue

            property_id = data.get("property_id")
            receiver_id = data.get("receiver_id")
            content = data.get("content", "").strip()

            if not property_id or not receiver_id or not content:
                await websocket.send_json({"type": "error", "message": "Données incomplètes"})
                continue

            # Sauvegarder en base
            service = MessagesService(db)
            msg = await service.create({
                "property_id": property_id,
                "sender_id": user_id,
                "receiver_id": receiver_id,
                "content": content,
                "is_read": False,
                "created_at": datetime.utcnow(),
            }, user_id=user_id)

            if not msg:
                await websocket.send_json({"type": "error", "message": "Erreur lors de l'envoi"})
                continue

            payload_out = {
                "type": "message",
                "id": str(msg.id),
                "property_id": str(msg.property_id),
                "sender_id": str(msg.sender_id),
                "receiver_id": str(msg.receiver_id),
                "content": msg.content,
                "is_read": msg.is_read,
                "created_at": msg.created_at.isoformat() if msg.created_at else None,
            }

            # Envoyer à l'expéditeur (confirmation)
            await ws_manager.send_to_user(user_id, payload_out)

            # Envoyer au destinataire s'il est connecté
            if receiver_id != user_id:
                await ws_manager.send_to_user(receiver_id, payload_out)

    except WebSocketDisconnect:
        ws_manager.disconnect(user_id, websocket)
    except Exception as e:
        logger.error("WS error user=%s: %s", user_id, str(e), exc_info=True)
        ws_manager.disconnect(user_id, websocket)
