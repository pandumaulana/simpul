<?php

namespace App\Models;

use CodeIgniter\Model;

class JobModel extends Model
{
    protected $table      = 'jobs';
    protected $primaryKey = 'job_id';
    protected $returnType = 'array';
    protected $useTimestamps = false;

    protected $allowedFields = [
        'type', 'payload', 'status', 'attempts', 'error',
        'run_at', 'started_at', 'finished_at',
    ];

    public function enqueue(string $type, array $payload, ?string $runAt = null): int
    {
        return (int) $this->insert([
            'type'    => $type,
            'payload' => json_encode($payload),
            'status'  => 'pending',
            'run_at'  => $runAt,
        ]);
    }

    public function claimNext(): ?array
    {
        $job = $this->where('status', 'pending')
                    ->groupStart()
                        ->where('run_at IS NULL')
                        ->orWhere('run_at <=', date('Y-m-d H:i:s'))
                    ->groupEnd()
                    ->orderBy('job_id', 'ASC')
                    ->first();

        if (! $job) {
            return null;
        }

        $this->update($job['job_id'], [
            'status'     => 'running',
            'started_at' => date('Y-m-d H:i:s'),
            'attempts'   => $job['attempts'] + 1,
        ]);

        $job['payload'] = json_decode($job['payload'], true);
        return $job;
    }

    public function markDone(int $jobId): void
    {
        $this->update($jobId, [
            'status'      => 'done',
            'finished_at' => date('Y-m-d H:i:s'),
        ]);
    }

    public function markFailed(int $jobId, string $error): void
    {
        $this->update($jobId, [
            'status'      => 'failed',
            'finished_at' => date('Y-m-d H:i:s'),
            'error'       => $error,
        ]);
    }
}
