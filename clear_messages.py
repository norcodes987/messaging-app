import boto3

dynamo = boto3.resource('dynamodb', region_name='ap-southeast-1')
table  = dynamo.Table('messaging-app-messages')

# Query all items in the conversation
response = table.query(
    KeyConditionExpression="PK = :pk",
    ExpressionAttributeValues={":pk": "CONV#alice#bob"}
)

items = response['Items']
print(f"Deleting {len(items)} messages...")

# Delete each one
with table.batch_writer() as batch:
    for item in items:
        batch.delete_item(Key={"PK": item["PK"], "SK": item["SK"]})

print("Done!")