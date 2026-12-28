class DeleteUndone extends Error {
  constructor() {
    super('the delete was undone');
    this.name = 'DeleteUndone';
  }
}

export default DeleteUndone;
