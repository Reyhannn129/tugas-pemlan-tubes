from __future__ import annotations

import os
from pathlib import Path
from typing import Protocol

import boto3


class ObjectStorage(Protocol):
    def put_document(self, content: bytes, object_key: str, content_type: str) -> None: ...

    def presign_download(self, object_key: str, expires_in: int) -> str: ...

    def delete_object(self, object_key: str) -> None: ...


class S3ObjectStorage:
    def __init__(self) -> None:
        endpoint = os.getenv("S3_ENDPOINT_URL")
        bucket = os.getenv("S3_BUCKET")
        access_key = os.getenv("S3_ACCESS_KEY_ID")
        secret_key = os.getenv("S3_SECRET_ACCESS_KEY")
        if not all((bucket, access_key, secret_key)):
            raise RuntimeError("Object storage is not configured")
        self.bucket = bucket
        self.ttl = int(os.getenv("S3_PRESIGNED_URL_TTL_SECONDS", "300"))
        self.client = boto3.client(
            "s3",
            endpoint_url=endpoint or None,
            aws_access_key_id=access_key,
            aws_secret_access_key=secret_key,
            region_name=os.getenv("S3_REGION", "us-east-1"),
        )

    def put_document(self, content: bytes, object_key: str, content_type: str) -> None:
        self.client.put_object(Bucket=self.bucket, Key=object_key, Body=content, ContentType=content_type)

    def presign_download(self, object_key: str, expires_in: int) -> str:
        return self.client.generate_presigned_url(
            "get_object",
            Params={"Bucket": self.bucket, "Key": object_key},
            ExpiresIn=expires_in,
        )

    def delete_object(self, object_key: str) -> None:
        self.client.delete_object(Bucket=self.bucket, Key=object_key)
