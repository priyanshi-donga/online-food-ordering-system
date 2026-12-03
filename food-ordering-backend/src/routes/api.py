from fastapi import APIRouter
from src.routes.auth import router as auth_router
from src.routes.categories import router as categories_router
from src.routes.foods import router as foods_router
from src.routes.addresses import router as addresses_router
from src.routes.carts import router as carts_router
from src.routes.orders import router as orders_router
from src.routes.payments import router as payments_router
from src.routes.delivery import router as delivery_router
from src.routes.reviews import router as reviews_router
from src.routes.admin import router as admin_router

api_router = APIRouter()

api_router.include_router(auth_router)
api_router.include_router(categories_router)
api_router.include_router(foods_router)
api_router.include_router(addresses_router)
api_router.include_router(carts_router)
api_router.include_router(orders_router)
api_router.include_router(payments_router)
api_router.include_router(delivery_router)
api_router.include_router(reviews_router)
api_router.include_router(admin_router)
