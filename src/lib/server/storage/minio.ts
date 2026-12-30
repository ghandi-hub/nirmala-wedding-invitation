import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '$env/dynamic/private';

export type StoredObject = {
	key: string;
	contentType: string;
	body: Uint8Array;
};

export type ObjectStorage = {
	put(object: StoredObject): Promise<void>;
	get(key: string): Promise<{ body: ReadableStream<Uint8Array>; contentType?: string } | null>;
	remove(key: string): Promise<void>;
	publicUrl(key: string): string;
	presignedUrl(key: string, expiresIn?: number): Promise<string>;
};

function configuration() {
	const endpoint = env.MINIO_ENDPOINT?.trim();
	const port = env.MINIO_PORT?.trim() || '9000';
	const accessKey = env.MINIO_ACCESS_KEY?.trim();
	const secretKey = env.MINIO_SECRET_KEY?.trim();
	const bucket = env.MINIO_BUCKET?.trim();
	if (!endpoint || !accessKey || !secretKey || !bucket) {
		throw new Error('Konfigurasi MinIO belum lengkap. Isi MINIO_ENDPOINT, MINIO_ACCESS_KEY, MINIO_SECRET_KEY dan MINIO_BUCKET.');
	}
	const protocol = env.MINIO_USE_SSL === 'true' ? 'https' : 'http';
	return { endpoint: `${protocol}://${endpoint}:${port}`, accessKey, secretKey, bucket };
}

let instance: ObjectStorage | undefined;

export function getObjectStorage(): ObjectStorage {
	if (instance) return instance;
	const config = configuration();
	const client = new S3Client({
		endpoint: config.endpoint,
		region: env.MINIO_REGION?.trim() || 'us-east-1',
		forcePathStyle: true,
		credentials: { accessKeyId: config.accessKey, secretAccessKey: config.secretKey }
	});
	instance = {
		async put(object) {
			await client.send(new PutObjectCommand({
				Bucket: config.bucket, Key: object.key, Body: object.body, ContentType: object.contentType
			}));
		},
		async get(key) {
			try {
				const result = await client.send(new GetObjectCommand({ Bucket: config.bucket, Key: key }));
				if (!result.Body) return null;
				return { body: result.Body.transformToWebStream(), contentType: result.ContentType };
			} catch (error) {
				if ((error as { name?: string }).name === 'NoSuchKey') return null;
				throw error;
			}
		},
		async remove(key) {
			await client.send(new DeleteObjectCommand({ Bucket: config.bucket, Key: key }));
		},
		publicUrl(key) {
			const base = env.MINIO_PUBLIC_URL?.trim();
			if (!base) throw new Error('MINIO_PUBLIC_URL belum diisi.');
			return `${base.replace(/\/$/, '')}/${key.split('/').map(encodeURIComponent).join('/')}`;
		},
		async presignedUrl(key, expiresIn = 900) {
			return getSignedUrl(client, new GetObjectCommand({ Bucket: config.bucket, Key: key }), { expiresIn });
		}
	};
	return instance;
}
