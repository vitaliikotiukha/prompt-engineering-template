from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies import get_item_service
from app.models.item import ItemCreate, ItemResponse, ItemUpdate
from app.services.item_service import ItemNotFoundError, ItemService

router = APIRouter(prefix="/items", tags=["items"])

ItemServiceDep = Annotated[ItemService, Depends(get_item_service)]


@router.get("")
def list_items(service: ItemServiceDep) -> list[ItemResponse]:
    return service.list_items()


@router.get("/{item_id}")
def get_item(
    item_id: str,
    service: ItemServiceDep,
) -> ItemResponse:
    try:
        return service.get_item(item_id)
    except ItemNotFoundError as err:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found") from err


@router.post("", status_code=status.HTTP_201_CREATED)
def create_item(
    payload: ItemCreate,
    service: ItemServiceDep,
) -> ItemResponse:
    return service.create_item(payload)


@router.patch("/{item_id}")
def update_item(
    item_id: str,
    payload: ItemUpdate,
    service: ItemServiceDep,
) -> ItemResponse:
    try:
        return service.update_item(item_id, payload)
    except ItemNotFoundError as err:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found") from err


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_item(
    item_id: str,
    service: ItemServiceDep,
) -> None:
    try:
        service.delete_item(item_id)
    except ItemNotFoundError as err:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found") from err
