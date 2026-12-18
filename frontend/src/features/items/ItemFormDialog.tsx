import { useState, type FormEvent } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  useCreateItemMutation,
  useListItemsQuery,
  useUpdateItemMutation,
} from '@/store/api/itemsApi';
import { closeItemDialog } from '@/store/slices/appSlice';
import type { RootState } from '@/store/store';

interface ItemFormBodyProps {
  mode: 'create' | 'edit';
  editingItemId: string | null;
  initialTitle: string;
  initialDescription: string;
  onClose: () => void;
}

function ItemFormBody({
  mode,
  editingItemId,
  initialTitle,
  initialDescription,
  onClose,
}: ItemFormBodyProps) {
  const [createItem, createState] = useCreateItemMutation();
  const [updateItem, updateState] = useUpdateItemMutation();

  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Title is required.');
      return;
    }

    try {
      if (mode === 'create') {
        await createItem({
          title: trimmedTitle,
          description: description.trim(),
        }).unwrap();
      } else if (mode === 'edit' && editingItemId) {
        await updateItem({
          id: editingItemId,
          body: {
            title: trimmedTitle,
            description: description.trim(),
          },
        }).unwrap();
      }
      onClose();
    } catch {
      setError('Could not save the item. Check validation and try again.');
    }
  };

  const isSaving = createState.isLoading || updateState.isLoading;

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="space-y-2">
        <Label htmlFor="item-title">Title</Label>
        <Input
          id="item-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={200}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="item-description">Description</Label>
        <Textarea
          id="item-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={2000}
          rows={4}
        />
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? 'Saving…' : 'Save'}
        </Button>
      </div>
    </form>
  );
}

export function ItemFormDialog() {
  const dispatch = useDispatch();
  const { itemDialogMode, editingItemId } = useSelector((state: RootState) => state.app);
  const { data: items } = useListItemsQuery();

  const open = itemDialogMode !== null;
  const editingItem =
    itemDialogMode === 'edit' && editingItemId
      ? items?.find((item) => item.id === editingItemId)
      : undefined;

  const handleClose = () => {
    dispatch(closeItemDialog());
  };

  const formKey = itemDialogMode === 'edit' ? `edit-${editingItem?.id ?? 'loading'}` : 'create-new';

  return (
    <Dialog open={open} onOpenChange={(next) => !next && handleClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{itemDialogMode === 'edit' ? 'Edit item' : 'Create item'}</DialogTitle>
        </DialogHeader>
        {itemDialogMode ? (
          <ItemFormBody
            key={formKey}
            mode={itemDialogMode}
            editingItemId={editingItemId}
            initialTitle={editingItem?.title ?? ''}
            initialDescription={editingItem?.description ?? ''}
            onClose={handleClose}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
