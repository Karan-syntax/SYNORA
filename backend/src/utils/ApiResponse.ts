export class ApiResponse<TData> {
  public readonly success = true
  public readonly message: string
  public readonly data: TData

  constructor(message: string, data: TData) {
    this.message = message
    this.data = data
  }
}
